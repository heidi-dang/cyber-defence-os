import { createHash } from "node:crypto";
import {
  canonicalSecurityEventV1Schema,
  sourceEventInputV1Schema,
  type SourceEventInputV1,
} from "@workspace/api-zod";

type SyntheticFixture = {
  name: string;
  input: unknown;
  attempts?: number;
  deliveryLost?: boolean;
};

type AcceptedSummary = {
  fixture: string;
  eventId: string;
  sourceCategory: SourceEventInputV1["sourceCategory"];
  sourceSystem: string;
  sourceEventId: string;
  eventType: string;
  observedAt: string;
  receivedAt: string;
  eventLagSeconds: number;
  deliveryAttempts: number;
  outOfOrder: boolean;
};

const simulatedOrganizationId = "00000000-0000-4000-8000-000000000001";
const replayReceivedAt = "2026-12-11T02:05:00.000Z";
const maxBatchSize = 3;

const identityEvent: SourceEventInputV1 = {
  schemaVersion: "1.0",
  sourceCategory: "identity",
  sourceSystem: "microsoft_graph",
  sourceEventId: "synthetic-signin-001",
  eventType: "identity.signin",
  observedAt: "2026-12-11T02:00:00.000Z",
  actor: { kind: "user", sourceId: "synthetic-user-001" },
  summary: "Synthetic sign-in event for replay validation.",
  facts: { riskLevel: "low", simulation: true },
};

const endpointEvent: SourceEventInputV1 = {
  schemaVersion: "1.0",
  sourceCategory: "endpoint",
  sourceSystem: "synthetic_endpoint",
  sourceEventId: "synthetic-endpoint-001",
  eventType: "endpoint.alert.created",
  observedAt: "2026-12-11T02:01:00.000Z",
  asset: { kind: "endpoint", sourceId: "synthetic-device-001" },
  summary: "Synthetic endpoint alert for replay validation.",
  facts: { severity: "high", simulation: true },
};

const emailEvent: SourceEventInputV1 = {
  schemaVersion: "1.0",
  sourceCategory: "email",
  sourceSystem: "synthetic_email",
  sourceEventId: "synthetic-email-001",
  eventType: "email.delivery.observed",
  observedAt: "2026-12-11T02:02:00.000Z",
  actor: { kind: "user", sourceId: "synthetic-user-002" },
  summary: "Synthetic email delivery event for replay validation.",
  facts: { attachmentCount: 0, simulation: true },
};

const cloudEvent: SourceEventInputV1 = {
  schemaVersion: "1.0",
  sourceCategory: "cloud",
  sourceSystem: "synthetic_cloud",
  sourceEventId: "synthetic-cloud-001",
  eventType: "cloud.permission.changed",
  observedAt: "2026-12-11T02:03:00.000Z",
  asset: { kind: "cloud_resource", sourceId: "synthetic-resource-001" },
  summary: "Synthetic cloud permission event for replay validation.",
  facts: { changeType: "simulation", simulation: true },
};

const oversizedFacts = Object.fromEntries(
  Array.from({ length: 40 }, (_, index) => [
    `synthetic_fact_${index}`,
    "x".repeat(2048),
  ]),
);

const fixtures: SyntheticFixture[] = [
  { name: "identity-first-seen", input: identityEvent },
  { name: "endpoint-first-seen", input: endpointEvent },
  { name: "email-first-seen", input: emailEvent },
  { name: "cloud-first-seen", input: cloudEvent },
  { name: "identity-duplicate", input: identityEvent },
  {
    name: "identity-out-of-order",
    input: {
      ...identityEvent,
      sourceEventId: "synthetic-signin-000",
      observedAt: "2026-12-11T01:59:00.000Z",
    },
  },
  {
    name: "identity-after-transient-retry",
    attempts: 2,
    input: {
      ...identityEvent,
      sourceEventId: "synthetic-signin-retry-001",
      observedAt: "2026-12-11T02:04:00.000Z",
    },
  },
  {
    name: "synthetic-delivery-lost",
    deliveryLost: true,
    input: {
      ...identityEvent,
      sourceEventId: "synthetic-signin-lost-001",
      observedAt: "2026-12-11T02:04:30.000Z",
    },
  },
  {
    name: "untrusted-tenant-id",
    input: {
      ...identityEvent,
      sourceEventId: "synthetic-signin-002",
      organizationId: simulatedOrganizationId,
    },
  },
  {
    name: "oversized-event",
    input: {
      ...identityEvent,
      sourceEventId: "synthetic-signin-003",
      facts: oversizedFacts,
    },
  },
];

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).sort(([left], [right]) =>
      left.localeCompare(right),
    );
    return `{${entries
      .map(
        ([key, entry]) =>
          `${JSON.stringify(key)}:${stableSerialize(entry)}`,
      )
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function connectorIdFor(event: SourceEventInputV1): string {
  return deterministicUuid(
    `synthetic-connector:${event.sourceCategory}:${event.sourceSystem}`,
  );
}

function deterministicUuid(seed: string): string {
  const bytes = createHash("sha256").update(seed).digest().subarray(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

function deduplicationKey(event: SourceEventInputV1): string {
  return [
    simulatedOrganizationId,
    connectorIdFor(event),
    event.sourceEventId,
  ].join(":");
}

function replaySyntheticEvents(inputFixtures: SyntheticFixture[]) {
  const seenEvents = new Set<string>();
  const latestObservedBySource = new Map<string, number>();
  const accepted: AcceptedSummary[] = [];
  const duplicates: string[] = [];
  const rejected: Array<{
    fixture: string;
    issues: Array<{ code: string; path: string }>;
  }> = [];
  const dropped: string[] = [];
  let outOfOrderCount = 0;
  let deliveryAttemptCount = 0;
  let retryCount = 0;
  let batchCount = 0;
  let largestBatch = 0;

  for (let offset = 0; offset < inputFixtures.length; offset += maxBatchSize) {
    const batch = inputFixtures.slice(offset, offset + maxBatchSize);
    batchCount += 1;
    largestBatch = Math.max(largestBatch, batch.length);

    for (const fixture of batch) {
      const attempts = fixture.attempts ?? 1;
      if (!Number.isInteger(attempts) || attempts < 1) {
        throw new Error(`Invalid synthetic delivery attempt count: ${fixture.name}`);
      }
      deliveryAttemptCount += attempts;
      retryCount += attempts - 1;

      if (fixture.deliveryLost) {
        dropped.push(fixture.name);
        continue;
      }

      const parsed = sourceEventInputV1Schema.safeParse(fixture.input);
      if (!parsed.success) {
        rejected.push({
          fixture: fixture.name,
          issues: parsed.error.issues.map((issue) => ({
            code: issue.code,
            path: issue.path.join("."),
          })),
        });
        continue;
      }

      const event = parsed.data;
      const dedupeKey = deduplicationKey(event);
      if (seenEvents.has(dedupeKey)) {
        duplicates.push(fixture.name);
        continue;
      }
      seenEvents.add(dedupeKey);

      const connectorId = connectorIdFor(event);
      const sourceKey = `${event.sourceCategory}:${event.sourceSystem}:${connectorId}`;
      const observedAt = Date.parse(event.observedAt);
      const latestObservedAt = latestObservedBySource.get(sourceKey);
      const outOfOrder =
        latestObservedAt !== undefined && observedAt < latestObservedAt;

      if (outOfOrder) {
        outOfOrderCount += 1;
      } else {
        latestObservedBySource.set(sourceKey, observedAt);
      }

      const eventId = deterministicUuid(`synthetic-event:${dedupeKey}`);
      const canonicalEvent = canonicalSecurityEventV1Schema.parse({
        ...event,
        eventId,
        organizationId: simulatedOrganizationId,
        connectorId,
        receivedAt: replayReceivedAt,
        deduplicationFingerprint: sha256(
          stableSerialize({
            organizationId: simulatedOrganizationId,
            connectorId,
            event,
          }),
        ),
      });

      accepted.push({
        fixture: fixture.name,
        eventId: canonicalEvent.eventId,
        sourceCategory: canonicalEvent.sourceCategory,
        sourceSystem: canonicalEvent.sourceSystem,
        sourceEventId: canonicalEvent.sourceEventId,
        eventType: canonicalEvent.eventType,
        observedAt: canonicalEvent.observedAt,
        receivedAt: canonicalEvent.receivedAt,
        eventLagSeconds:
          (Date.parse(canonicalEvent.receivedAt) -
            Date.parse(canonicalEvent.observedAt)) /
          1000,
        deliveryAttempts: attempts,
        outOfOrder,
      });
    }
  }

  const lags = accepted.map((event) => event.eventLagSeconds);
  const lagTotal = lags.reduce((total, lag) => total + lag, 0);
  return {
    mode: "synthetic-only",
    externalConnections: 0,
    fixtureCount: inputFixtures.length,
    processing: {
      maxBatchSize,
      batches: batchCount,
      largestBatch,
    },
    counts: {
      accepted: accepted.length,
      duplicates: duplicates.length,
      rejected: rejected.length,
      dropped: dropped.length,
      deliveryAttempts: deliveryAttemptCount,
      retries: retryCount,
      outOfOrder: outOfOrderCount,
    },
    syntheticDeliveryLossRate:
      inputFixtures.length === 0
        ? 0
        : Number((dropped.length / inputFixtures.length).toFixed(3)),
    eventLagSeconds: {
      count: lags.length,
      min: Math.min(...lags),
      max: Math.max(...lags),
      average: Number((lagTotal / lags.length).toFixed(1)),
    },
    accepted,
    duplicates,
    dropped,
    rejected,
  };
}

const result = replaySyntheticEvents(fixtures);
const expectedCounts = {
  accepted: 6,
  duplicates: 1,
  rejected: 2,
  dropped: 1,
  deliveryAttempts: 11,
  retries: 1,
  outOfOrder: 1,
};

if (
  result.counts.accepted !== expectedCounts.accepted ||
  result.counts.duplicates !== expectedCounts.duplicates ||
  result.counts.rejected !== expectedCounts.rejected ||
  result.counts.dropped !== expectedCounts.dropped ||
  result.counts.deliveryAttempts !== expectedCounts.deliveryAttempts ||
  result.counts.retries !== expectedCounts.retries ||
  result.counts.outOfOrder !== expectedCounts.outOfOrder ||
  result.processing.largestBatch > result.processing.maxBatchSize ||
  result.eventLagSeconds.min !== 60 ||
  result.eventLagSeconds.max !== 360 ||
  result.eventLagSeconds.average !== 210
) {
  throw new Error("Synthetic replay invariants failed.");
}

console.log(JSON.stringify(result, null, 2));
