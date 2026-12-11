# Security Event Ingestion Design

**Status:** Proposed design; no ingestion implementation is enabled  
**Scope:** Persistence, idempotency, bounded processing, backpressure, and replay  
**Applies to:** The v1 normalized event contract and future authenticated connectors

## Decision summary

Use PostgreSQL as the first durable event store and work queue. Persist a validated, tenant-scoped canonical event and its processing-state row in one transaction. Do not acknowledge an event until that transaction commits. Add an external queue only when load tests show PostgreSQL cannot meet the agreed throughput and latency targets; if added, publish through a transactional outbox rather than a database-plus-queue dual write.

This is a design recommendation, not permission to create an ingestion route. Sign-in and connector identity remain unresolved, so live tenant ingestion stays disabled.

## Security and data principles

- Resolve the organization and connector from authenticated server-side identity. Never accept tenant or connector IDs from the event body.
- Require a verified connector identity and an active organization membership or service authorization before opening a tenant transaction.
- Set the tenant context transaction-locally and enforce `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` on every tenant-owned event and processing table.
- Use separate least-privilege roles for schema changes, event ingestion, and background processing. Runtime roles must not be superusers or have `BYPASSRLS`.
- Persist only contract-validated, allowlisted, redacted facts. Do not store raw vendor payloads, credentials, access tokens, or unredacted message bodies.
- Keep event records immutable. Store processing state, retries, and replay attempts separately so reprocessing never rewrites source evidence.
- Do not log event payloads. Logs and metrics may include a request correlation ID, bounded error codes, connector ID, and aggregate counts.

## Proposed storage model

### `security_events`

Append-only canonical event store. Candidate columns:

| Field | Purpose |
|---|---|
| `id` | Server-generated event UUID |
| `organization_id` | Tenant boundary; set from trusted connector context |
| `connector_id` | Registered connector identity; must belong to the organization |
| `schema_version` | Contract version |
| `adapter_version` | Adapter/normalizer version needed to explain mappings |
| `source_category`, `source_system`, `source_event_id` | Source provenance and stable deduplication inputs |
| `observed_at`, `received_at` | Source time and server receipt time; retain both |
| `deduplication_fingerprint` | SHA-256 of stable canonical content plus tenant and connector scope |
| `event_type`, `actor`, `asset`, `summary`, `facts` | Validated normalized event fields; no raw payload |
| `created_at` | Database insertion time |

Use a unique constraint on `(organization_id, connector_id, source_system, source_event_id)`. Keep this table unpartitioned for the first implementation so PostgreSQL can enforce that tenant-scoped uniqueness directly. Revisit partitioning only after measured volume requires it; partitioning must not weaken idempotency.

### `security_event_processing`

One row per event, inserted in the same transaction as the event. Candidate fields: `organization_id`, `event_id`, `status`, `attempt_count`, `available_at`, `lease_expires_at`, `processed_at`, and a bounded `last_error_code`. Enforce a composite foreign key to the event so a processing row cannot cross tenants.

Use `pending`, `leased`, `processed`, and `dead_letter` states. Workers claim a bounded batch with `FOR UPDATE SKIP LOCKED`, apply tenant context for each transaction, and lease rows with an expiry so a crashed worker does not strand work.

### `security_event_attempts`

Append-only processing history: tenant, event ID, attempt number, start/end time, outcome, replay reason, and a bounded error code. Do not store stack traces or event payloads. This record supports audit and repeatable failure analysis.

### `connector_checkpoints`

For polling connectors, keep the opaque provider cursor scoped to one organization and connector. Update a cursor only in the same transaction that durably records all events covered by that cursor. Encrypt cursor material if it contains sensitive data. Webhook connectors may not need checkpoints.

All tenant-owned tables require forced RLS, tenant-scoped indexes, and the same-organization foreign-key rules used by the existing tenant schema. The connector table and trusted connector identity model must exist before adding the event foreign keys.

## Idempotency and duplicate handling

1. Require a stable `source_event_id`; adapters must derive one deterministically when a provider has no native event ID. Reject events without one rather than guessing from timestamps or mutable content.
2. Deduplicate on `(organization_id, connector_id, source_system, source_event_id)`. This identity is stable across HTTP retries and connector reconnects.
3. Treat the fingerprint as a content-change diagnostic, not as the primary deduplication key.
4. Insert the event with `ON CONFLICT DO NOTHING`. Insert its processing row only if the event insert succeeded. A duplicate must never create another processing job or overwrite the first record.
5. If the same deduplication key arrives with a different fingerprint, keep the first event unchanged and record a bounded conflict metric/audit signal. Do not expose the original event to the connector response.
6. A response lost after database commit is safe: the connector retries, the unique constraint recognizes the event, and the service returns an idempotent duplicate result.
7. When event content expires, retain only a tenant-scoped HMAC-SHA-256 digest of the idempotency tuple for **30 additional days**. Store a key version, never log the digest, and do not retain the raw source event ID in the tombstone. The digest remains potentially linkable data and is subject to privacy review.
8. During the tombstone window, matching deliveries are acknowledged as expired duplicates and are not reinserted. After the tombstone expires, reject automatic backfills whose `observed_at` is more than **90 days old**; do not silently recreate expired event content.

The contract currently requires `source_event_id`; it already excludes tenant and connector IDs from adapter input. Add `adapter_version` to persisted provenance before implementing storage; it is distinct from the event schema version.

## Bounded ingestion and backpressure

Initial proposed request limits:

- Maximum 100 events per batch.
- Maximum 1 MiB serialized request body, whichever limit is reached first.
- Keep the existing 64 KiB per-event schema limit.
- Maximum 100 rows per worker claim and 100 events per manual replay request.

Validate the entire batch before opening a write transaction. If any event is malformed, oversized, attempts to set trusted tenant metadata, or falls outside the automatic backfill window, reject the batch without partial writes. Duplicates are valid idempotent outcomes, not validation failures.

Return `202 Accepted` only after the transaction commits. Return:

- `400` or `422` for invalid request structure or event schema, with bounded issue paths but no echoed event data.
- `413` for body or event size limits.
- `401` or `403` when connector identity or scope is invalid.
- `422` with a bounded `stale_event` code when `observed_at` is older than the automatic backfill horizon.
- `429` or `503` with `Retry-After` when rate limits, database health, or queue high-water marks require backpressure.

Do not acknowledge work into an in-memory queue. Keep the first implementation database-backed. Measure pending depth, oldest pending age, database pool pressure, and per-tenant rates. Configure global and per-tenant high-water marks only after a load test; when exceeded, refuse new work before durable acceptance. Apply per-connector rate limits and fair worker scheduling so one tenant cannot consume the entire processing budget.

For uncertain outcomes such as a connection loss during commit, return a retryable error. The source must retry using the same idempotency key. Never report a failed or uncommitted write as accepted.

## Retry, failure, and replay

- Delivery is at-least-once; downstream processing must be idempotent. Do not claim exactly-once delivery.
- Retry transient processing failures up to five total attempts with exponential backoff, jitter, and a 15-minute cap. Mark permanent failures immediately. Move events to `dead_letter` after the retry limit and alert an operator.
- Store a bounded error code and attempt history; do not persist secrets, stack traces, or raw rejected payloads.
- Preserve `observed_at`, original `received_at`, source IDs, and event contents during replay. A replay creates a new processing attempt; it does not create a new event or alter source evidence.
- Require an authenticated, tenant-scoped operator action with a reason, audit record, and maximum batch size. Start with dry-run support. No response actions or external side effects are allowed from replay.
- Replaying an event must not duplicate downstream incidents or other derived records; derived writes need their own unique key based on the source event and rule/version.
- For polling sources, advance the connector checkpoint only after every covered event is durable. On restart, replaying the provider page must be safe through the same unique constraint.

## Backfill and late-arriving events

Allow automatic connector backfill for events with `observed_at` at or after `as_of - 90 days`, where `as_of` is server time in UTC. Reject older events with a bounded `stale_event` result before writing any part of the batch. The exact cutoff is inclusive: an event exactly at the boundary is eligible; an event one instant older is not.

This 90-day source-event age limit is separate from 90 days of event-content retention measured from `received_at`, and from the 30-day tombstone period after event deletion. The three clocks must not reset one another. Replays of stored events may repeat processing but cannot change `observed_at` or `received_at`; the replay path cannot import deleted events or bypass the automatic backfill limit.

Define and test a per-connector tolerance for future `observed_at` timestamps before enabling a connector. Reject events beyond that tolerance rather than allowing a future timestamp to evade the stale-event cutoff. Any exception for older historical recovery requires a separately authorized, audited import design; no such bypass is enabled by this proposal.

## Ordering, lag, and health metrics

Accept valid out-of-order events and preserve both timestamps; do not discard them. Track late-arrival counts and event lag (`received_at - observed_at`) per connector. Detection rules that depend on time windows must use event time with a documented watermark and late-event policy.

Expose aggregate health metrics: accepted and duplicate counts, stale-event rejections, validation failures, conflicting source IDs, pending depth, oldest pending age, retry/dead-letter counts, event-lag percentiles, rate-limit responses, and database write failures. Keep metrics tenant-scoped or aggregated; do not put event summaries, facts, email subjects, or credentials in metric labels.

## Retention and deletion

Normalized event data is sensitive customer security telemetry. The provisional target is **90 days of rolling retention** for normalized security events, followed by tenant-scoped deletion. Keep a digest-only idempotency tombstone for **30 additional days after event-content deletion**, for a maximum of approximately 120 days from receipt when deletion runs on schedule. The tombstone contains a tenant/connector/source-scoped keyed digest, not the source event ID or event content. Both periods remain provisional and require privacy/legal review. Audit records use a separate retention policy.

Before a pilot, confirm both periods, customer export behavior, deletion schedule, legal holds, and audit-log retention through privacy/legal review and customer agreements. Do not hard-code the provisional targets until that review is complete. Event expiry removes the event and its processing state and attempt history; it does not remove connector checkpoints, which follow a separate connector-disconnect/offboarding policy. Keep any legally required audit record separate from deleted event content.

### Tenant-scoped deletion acceptance checks

The retention worker is not implemented yet. Before pilot approval, verify all of the following using synthetic development data and the actual restricted worker role:

- [ ] Compute eligibility from immutable `received_at` in UTC, not provider-controlled `observed_at`. With a fixed `as_of` time, rows older than the 90-day cutoff are eligible; rows exactly at and newer than the cutoff remain. Confirm the exact cutoff operator in code and tests.
- [ ] A duplicate delivery or replay does not refresh `received_at` or extend retention.
- [ ] Obtain tenant scope only from trusted scheduled-job context and set it transaction-locally. Missing or invalid tenant context fails closed.
- [ ] Delete only the selected tenant’s expired events. Include another tenant’s expired and unexpired records in the test and prove they remain present and inaccessible.
- [ ] Verify forced RLS on event, processing-state, and attempt tables. The worker is not a superuser and has no `BYPASSRLS`; the ordinary API role does not receive deletion privileges.
- [ ] Delete an expired event and its processing state and attempt history in one bounded transaction. Preserve connector checkpoints during event expiry; test their deletion separately under connector offboarding.
- [ ] Do not race active workers: valid leases defer deletion; expired leases do not make the event eligible for processing again.
- [ ] A failure midway through a batch rolls back that batch. Retrying the job is safe, idempotent, and does not delete rows outside the selected tenant or cutoff.
- [ ] Record a tenant-scoped deletion audit entry with run ID, cutoff, timestamp, and counts only. Do not copy event summaries, facts, source IDs, or payloads into that audit entry.
- [ ] Inventory and verify deletion from any future cache, search index, object storage, analytics store, or derived evidence store. The current design has no such event copies.
- [ ] Create the keyed tombstone as part of the event-expiry transaction. Verify it contains no event payload or raw source ID, is tenant/connector scoped, is never logged, and expires 30 days after content deletion.
- [ ] Verify matching retries are treated as expired duplicates during the tombstone window; after expiry, automatic backfills older than 90 days by `observed_at` are rejected and cannot silently recreate expired events.
- [ ] With a fixed UTC `as_of`, accept an event exactly at the 90-day backfill boundary and reject one just older. Reject future `observed_at` values outside the connector’s configured clock-skew tolerance.
- [ ] Verify replaying a stored event cannot refresh retention timestamps or bypass the automatic backfill limit. Any historical-import exception requires a separate authorization and audit design.
- [ ] Test tombstone key-version lookup during rotation, and ensure old key versions remain available only until all tombstones using them expire.
- [ ] Keep audit-log retention separate from the 90-day event-content target, and test customer export, legal hold, and offboarding behavior against the approved policy.

The 90-day event-content target, 30-day additional tombstone period, and 90-day automatic backfill horizon remain provisional until privacy/legal review and connector validation approve them. None is implemented in code.

## Implementation gates

Do not implement the event tables or ingestion route until all of these are true:

1. Sign-in and connector authentication establish trusted organization and connector identity.
2. The connector registration and secret-rotation/revocation model is defined.
3. Event retention, tombstone, automatic backfill, and future-clock-skew requirements are approved.
4. A restricted ingestion role and worker role are provisioned and verified; neither bypasses RLS.
5. Tenant-isolation, concurrent duplicate, transaction-failure, worker-crash/lease-expiry, poison-event, replay, and backpressure tests pass.
6. Load tests set queue and rate-limit thresholds and verify a saturated service rejects work without acknowledging it.

The current sign-in decision is deferred, so this design adds no schema, route, worker, or live connector. The offline replay harness remains the only event-processing executable.
