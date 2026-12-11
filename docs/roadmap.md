# Cyber Defence OS — Development Roadmap

**Version:** 0.1  
**Status:** Active — initial platform and event-contract work in progress  
**Planning horizon:** 24–28 weeks  
**Initial market:** Australian SMBs and MSPs  
**Source:** Product strategy and MVP development brief provided in this conversation

## Roadmap objective

Deliver a pilot-ready, AI-assisted managed detection and response (MDR) service for Australian SMBs. The first release connects supported Microsoft 365/Entra and established endpoint-security sources, turns evidence into actionable incidents, supports analyst investigation, and enables carefully authorised and independently verified responses.

This roadmap treats the brief’s 24–28 weeks as a target, not a commitment. Weeks are planning ranges; stage exits and security gates determine whether work can proceed.



## Current implementation status

- **Stage 0:** Engineering scope is established. A researched connector shortlist is in [docs/connector-shortlist.md](connector-shortlist.md): Entra sign-in via Graph is the first Microsoft candidate, Defender for Business is the first endpoint candidate, with Huntress as an MSP alternative and CrowdStrike as a later customer-led option. The provisional pilot service model is business-hours triage with critical after-hours notification, planned for weekdays 09:00–17:00 in each customer's local time, with notifications to named customer primary and backup contacts. Staffing, holiday handling, contact consent, escalation, and response targets remain unapproved. License/tenant validation, pilot installed base, data region, and market decisions also remain open.
- **Stage 1:** Development tenant tables use forced RLS and a restricted application role. Bearer authentication is deliberately deferred, so the stage is incomplete and tenant routes remain fail-closed.
- **Stage 2:** A versioned, source-neutral v1 event envelope and an offline replay lab cover synthetic identity, endpoint, email, and cloud events. The lab batches events, tracks source provenance, and simulates deduplication, ordering, schema rejection, lag, delivery loss, and retries. The proposed PostgreSQL-backed persistence, idempotency, backpressure, and replay design is documented in [docs/ingestion-design.md](ingestion-design.md); it remains design-only, with no ingestion endpoint or live integration enabled. Provisional targets are 90 days for normalized event content, 30 additional days for digest-only idempotency tombstones, and a 90-day automatic backfill limit by source observed_at. They remain pending privacy/legal and connector review; audit-log retention is separate. Tenant-scoped deletion acceptance checks are documented; no retention worker exists.
- **Next:** Validate Entra Graph access and Defender for Business multi-tenant alert support in licensed test tenants; compare pilot MSP installed base and vendor data-handling terms. Validate staffing for the weekday 09:00–17:00 customer-local planning window, define holiday handling and critical-event rules, confirm customer contact consent, and test notification delivery and no-ack fallback before publishing only targets that staffing can meet. Resolve trusted connector identity, capacity thresholds, future-clock-skew tolerance, and privacy/legal approval of the 90/30/90-day event policies before implementation. Sign-in remains deferred; no live connector is enabled.

## Outcomes and release boundary

By the end of the pilot, a consenting customer should be able to:

- Connect and disconnect a supported Microsoft 365 tenant with documented, least-privilege permissions.
- See tenant-scoped identity and endpoint inventories and integration health.
- Receive traceable security events and a small, tested set of high-value detections.
- Investigate evidence-linked incidents, understand uncertainty, and communicate ownership and next steps.
- Approve supported response actions through a separate authorisation service and verify their outcomes.
- Use a documented business-hours monitoring and critical-escalation service.

**Not in this release:** a proprietary EDR engine or kernel driver, an enterprise SIEM replacement, autonomous unrestricted remediation, universal protection claims, or a 24/7 human-monitoring promise without a staffed or contracted service.

## Delivery roadmap

| Stage | Target | Outcome | Main work | Exit gate |
|---|---:|---|---|---|
| 0. Validate and design | Weeks 1–3 | Scope, customer problem, architecture, and operating assumptions are testable | Interview SMB buyers and MSPs; validate willingness-to-pay hypotheses; confirm supported Microsoft plans and API entitlements; choose endpoint integration candidates; define service coverage; threat-model trust boundaries; map data flows; begin Australian privacy, employment, and licensing review | Product scope and architecture are approved; every high-risk unknown has an owner, a decision date, and a fallback |
| 1. Secure platform foundation | Weeks 2–6 | A tenant-aware product shell exists | Organisation and user management; OIDC authentication and MFA; backend-enforced roles; tenant-scoped APIs and jobs; integration registration; audit events; versioned API/event contracts; CI checks, dependency and secret scanning, SBOM generation; development and test environments | Cross-tenant access tests pass across API, database, background jobs, object storage, and investigation context; integration secrets are tenant-scoped |
| 2. Telemetry and test lab | Weeks 3–8 | Events can be safely ingested, replayed, and traced | Canonical event schema; authenticated ingestion; validation, normalisation, deduplication, retries, bounded processing, provenance, and health metrics; isolated Windows/macOS and test Microsoft tenant; synthetic test data and controlled, authorised simulations | Event loss, lag, retries, and provenance are measurable; replay/regression tests produce repeatable results |
| 3. Microsoft 365 and identity | Weeks 5–11 | First customer-facing protection integration works | Tenant onboarding and consent; least-privilege permission review; credential storage; Entra identity inventory; sign-in and supported security signal ingestion; privileged-role and OAuth-consent monitoring; supported mailbox signals; integration health and disconnect/revocation flow | A test tenant connects, produces traceable events, reports health, and disconnects with access revoked; unsupported license/API capabilities are clearly surfaced |
| 4. Endpoint integration | Weeks 7–14 | Supported endpoint visibility is available without building a new endpoint engine | Evaluate established endpoint products/adapters; complete license and distribution review; register devices; inventory and agent health; ingest supported security alerts and telemetry; evidence collection; implement response adapter only where vendor capability and authorization permit; test signing and recovery requirements early | Windows and macOS events map to the right tenant and asset; compatibility, licensing, health, and recovery behavior are documented; no proprietary kernel driver is required |
| 5. Detection and incident workflow | Weeks 10–17 | A small set of evidence-backed alerts becomes manageable incidents | Versioned rules and test harness; identity/device correlation; temporal correlation; severity and confidence; duplicate suppression; incident ownership and lifecycle; evidence timeline; analyst notes; reports; false-positive review | Every released rule has evidence requirements, labelled tests, severity, limitations, and regression coverage; incidents retain links to original source events |
| 6. AI investigation and controlled response | Weeks 14–21 | AI assists analysts while response authority remains outside the model | Scoped context builder; minimisation/redaction; provider and processing-location decision; evidence-grounded summaries and timelines; fact/hypothesis/missing-evidence separation; evaluation set; structured action proposals; independent policy/approval service; idempotent execution journal; timeouts, verification, and emergency stop | AI cannot access credentials, change policy, cross tenants, approve itself, or execute directly; all supported high-impact actions are authorised, audited, and independently verified |
| 7. MDR operations and customer experience | Weeks 17–24 | Product workflows and human service responsibilities fit together | Analyst queue and assignment; customer and MSP views; escalation rules and contacts; notifications; reporting; service coverage language; onboarding/support runbooks; customer-specific policy; usage and cost instrumentation | A pilot customer can onboard, understand coverage and responsibilities, receive updates, and identify the owner and status of every incident |
| 8. Pilot and release hardening | Weeks 23–28 | A controlled pilot is ready for a production decision | Authorised pilot; independent security review; privacy/legal and permission review; detection and AI evaluation; endpoint compatibility; backup restoration and disaster recovery rehearsal; signed-release verification; canary, pause, and rollback rehearsals; incident-response exercise; customer feedback | All mandatory release gates pass; critical security issues block release; operating coverage, limitations, and customer responsibilities are explicit |

## Critical path and parallel work

**Critical path:** architecture and threat model → tenant foundation → telemetry pipeline → Microsoft and endpoint integrations → tested detections and incidents → AI investigation and response authorization → MDR operations → pilot decision.

Start these in parallel and keep them active throughout: customer/MSP discovery, privacy and legal review, licensing decisions, test-lab setup, CI security controls, release-signing design, service-operating-model design, and pilot recruitment. Do not defer privacy review until launch or ship endpoint software before signing, recovery, staged rollout, and rollback controls exist.

## First two weeks: kickoff backlog

| Priority | Work item | Deliverable / acceptance signal | Suggested owner |
|---|---|---|---|
| P0 | Name a single product approver and technical/security decision-maker | Decision owners and escalation path recorded | Founder / product lead |
| P0 | Run structured interviews with SMB buyers and MSPs | Interview notes answer current tools, unserved workflow, buyer, urgency, and willingness-to-pay questions | Product lead |
| P0 | Confirm one initial customer segment and pilot service hours | Segment, supported hours, critical escalation path, and exclusions documented | Product + operations |
| P0 | Validate Microsoft integration scope against real test tenants and license tiers | Permission matrix, supported signals, API limits, and unsupported states recorded | Integration engineer |
| P0 | Choose endpoint evaluation shortlist and decision criteria | Candidates scored for telemetry, response support, licensing, deployment, and recovery | Security/endpoint lead |
| P0 | Draw trust-boundary and data-flow diagrams | Control, data, investigation, response, and audit planes; sensitive data flows and third parties identified | Security architect |
| P0 | Create initial threat model and risk register | Tenant isolation, credential handling, prompt injection, response misuse, supply chain, and outage risks have mitigations and owners | Security architect |
| P1 | Define canonical event and evidence envelope | Draft versioned schema includes tenant, source, timestamps, asset/identity references, provenance, and integrity metadata | Backend lead |
| P1 | Establish isolated test environments and data-handling rules | Test Microsoft tenant and endpoint lab access are restricted; no production customer data used for early tests | QA/security |
| P1 | Start privacy, employment, AI-processing, and open-source license reviews | Questions and decisions are tracked before telemetry collection and technology adoption | Product + counsel |

**Two-week decision checkpoint:** proceed with the proposed scope only if customer interviews support the buyer/problem, the Microsoft permission and licensing path is viable, an endpoint strategy can avoid a proprietary driver, and the pilot service can be described honestly. Otherwise narrow or re-sequence before building integrations.

## Release gates

### Gate A — Foundation ready

- Authentication, authorization, tenant scoping, audit logging, and integration-secret boundaries have passing tests.
- Cross-tenant tests cover API, persistence, jobs, object storage, and AI context construction.
- Data classification, retention assumptions, and incident handling are documented.

### Gate B — Integrations and detections ready for pilot

- Events are replayable and traceable to their source; pipeline health and failure states are visible.
- Each production detection has labelled tests, evidence requirements, severity, limitations, and regression coverage.
- Microsoft and endpoint permissions, licensing, supported plans, and disconnect procedures are documented.
- Pilot data is customer-authorised; test and production environments are separated.

### Gate C — Response and AI ready for pilot

- AI output is schema-validated, evidence-linked, and distinguishes facts, hypotheses, and missing evidence.
- Untrusted email, logs, and event descriptions are treated as data, not model instructions.
- Model inputs are minimised; provider, processing location, retention, and subprocessors are reviewed and disclosed.
- Response actions require independent policy checks and required human approval; outcomes are independently verified.
- Emergency stop, timeout, idempotency, failed-action reporting, and audit trails are tested.

### Gate D — Pilot release decision

- Independent security review findings are triaged; critical issues are closed before release.
- Tenant-isolation suite passes; backup restoration and rollback rehearsals pass.
- Signed release provenance and staged rollout controls are verified.
- Support ownership, monitoring hours, escalation contacts, customer responsibilities, and limitations are documented.
- Pilot participants have consented and can provide feedback through a defined process.

## Proposed pilot scorecard

These are proposed acceptance targets from the source brief, not demonstrated product performance or customer-facing SLAs. Baselines, datasets, test conditions, and measurement windows must be documented before reporting results.

| Area | Proposed pilot target |
|---|---|
| Detection quality | ≥95% precision for selected high-confidence rules; ≥90% recall on labelled in-scope scenarios; ≤5% false positives on representative benign scenarios |
| Evidence | 100% of production detections linked to evidence; 100% of production rules have regression tests |
| Alert operations | 95% of critical alerts delivered within five minutes of event availability; ≥90% duplicate suppression on defined tests |
| Response safety | 100% authorization checks and audit records for supported high-impact actions; 100% independent verification; zero unauthorized actions; zero failed actions reported as successful |
| Reliability | ≥99.5% monthly availability during pilot; ≥99.9% telemetry delivery in supported test conditions; complete event provenance |
| Recovery | Critical backup restoration and release rollback rehearsals pass |
| Commercial learning | Onboarding time, integration success, endpoints covered, incident handling time, AI and infrastructure cost, support cost, and willingness to pay are measured |

## Team and decision model

The source brief proposes a 4–6 person core team: technical/security lead, backend engineer, integration/backend engineer, endpoint/security engineer, frontend engineer, and security operations/QA engineer. Combine roles only when capability and review independence remain adequate.

Bring in external specialists early for Australian privacy/employment-law review, independent security assessment, endpoint signing advice if needed, licensing review, and MDR operating-model design. Assign one approver for scope and release decisions; named role assignments remain open until the team is confirmed.

## Risks that can move the date

| Risk / unknown | Why it matters | Decision or mitigation |
|---|---|---|
| Microsoft licensing or API entitlement differs by customer | Breaks coverage assumptions and onboarding | Validate the target license matrix during discovery; make unsupported signals visible; define fallback tiers |
| Endpoint integration requires more than an adapter | Can add signing, compatibility, licensing, and recovery work | Evaluate candidates by Week 3; do not assume a proprietary agent or driver fits the MVP |
| Tenant isolation is not enforced end-to-end | A severe customer-data exposure | Build isolation tests across every data path before customer telemetry |
| Detection quality is weak or unrepresentative | Alert fatigue undermines trust | Use labelled scenarios plus benign activity; stage rules and track precision/recall |
| AI processing crosses unapproved boundaries or invents conclusions | Privacy, trust, and response risks | Decide provider and region explicitly; minimise inputs; require evidence references and human review |
| Response adapter behaves differently across tenants/vendors | Unsafe or falsely reported containment | Keep actions narrow, policy-gated, idempotent, audited, and independently verified |
| “MDR” coverage exceeds actual staffing | Creates a service and customer-expectation gap | Define business-hours coverage and critical escalation; do not claim 24/7 without real coverage |
| Pilot customers are unavailable | Delays validation and commercial learning | Recruit 3–5 design partners and 3–5 MSP/IT providers early, with consent and clear pilot boundaries |
| Build scope expands into a broad security platform | Threatens schedule and security quality | Require explicit approval for scope changes; protect exclusions and stage gates |

## Open decisions to resolve before committing delivery

1. Who is the single approver, and who owns technical/security decisions?
2. Which Microsoft 365/Entra license tiers will the pilot support, given Graph access requirements and 7-day Free versus 30-day P1/P2 log retention?
3. Which endpoint should the pilot validate first: Defender for Business, Huntress, or CrowdStrike, based on installed base, entitlements, API scope, and data handling?
4. Which AI provider and processing locations are permitted for pilot data?
5. What staffing/holiday exceptions, critical-event criteria, contact consent, no-ack fallback, and response targets can the pilot support?
6. Which pilot customers and MSP partners are available, and what telemetry are they authorising?
7. What budget and team availability are approved, and which external reviews are funded?
8. Do the provisional 90-day event-content, 30-day additional digest-tombstone, and 90-day automatic backfill policies meet privacy/legal and customer requirements; what future-clock-skew tolerance and separate audit-log retention apply?

## Planning assumptions and confidence

- The 24–28 week schedule assumes an experienced 4–6 person team, existing cloud infrastructure, test Microsoft tenants, early external reviews, available pilot participants, and established endpoint products.
- The schedule does not include a proprietary EDR engine, a kernel driver, a full enterprise SIEM, formal certification, or a staffed 24/7 SOC.
- The source brief’s indicative budget of A$366k–A$695k is a planning estimate, not a quote. It excludes ongoing operating costs and full 24/7 SOC staffing; validate it against the actual team, vendors, and pilot design.
- The timeline is **medium-to-low confidence** until Microsoft entitlements, endpoint selection, customer discovery, data-residency choices, and service coverage are confirmed.
- If an assumption fails, reduce scope or extend the schedule; do not bypass security gates to preserve a date.
