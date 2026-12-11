# Pilot Service Coverage Options

**Status:** Provisional model and planning window selected; staffing and service targets remain open  
**Audience:** Australian SMB and MSP pilot planning

## Provisional target

The selected provisional model is **defined business-hours triage with a separate critical after-hours notification path**. The planning window is **weekdays, 09:00–17:00 in each customer's local time**. This is not a staffing commitment or an SLA. Confirm the staffed schedule, holiday handling, severity rules, response targets, and customer responsibilities before onboarding. Do not describe the pilot as 24/7 monitored unless a staffed internal roster or a contracted provider can prove and deliver that coverage.

The provisional after-hours path notifies the customer's named primary and backup contacts. It must not imply that a human analyst will investigate every alert outside the published hours. Security response actions remain separately authorized and are not part of this coverage decision.

## Coverage options

| Model | What the customer receives | Main tradeoff | When it fits |
|---|---|---|---|
| **A. Business-hours triage with critical after-hours notification** | Analysts review the agreed queue during published hours. A defined critical-event rule can notify the customer's named contact or contracted partner outside those hours. | Lower operating cost, but non-critical events wait until the next coverage window. | Recommended starting point for a controlled pilot without a proven 24/7 roster. |
| **B. Contracted 24/7 SOC coverage** | A named internal roster or contracted SOC continuously monitors the agreed signals and follows a documented escalation process. | Higher cost and operational dependency; vendor handoffs, responsibilities, and service levels must be explicit. | Only after staffing or a signed partner contract, escalation tests, and service metrics are verified. |
| **C. Software-only, customer-led response** | The product presents alerts and workflow tools; the customer or MSP owns triage, monitoring hours, and escalation. | Lowest service commitment, but customers must provide their own operational coverage. | Appropriate when the pilot is testing the platform, not a managed monitoring service. |

## Minimum pilot operating agreement

Before any pilot claim is made, record:

1. **Coverage window:** validate the provisional weekday 09:00–17:00 customer-local window against the staffed roster; define holiday handling and which customer or MSP staff own the queue.
2. **After-hours rule:** define what qualifies as critical, confirm named customer primary and backup contacts, set acknowledgement expectations, and decide what happens if nobody responds.
3. **Response targets:** separate targets for alert delivery, human acknowledgement, investigation start, and customer update. Do not label targets as an SLA until staffing and measurement support them.
4. **Scope and exclusions:** supported integrations and detections, unsupported licenses/signals, customer-side prerequisites, and events that are informational rather than actively monitored.
5. **Customer responsibilities:** contact maintenance, endpoint and tenant access, consent, escalation decisions, and authorization for any response.
6. **Response boundary:** notification or analyst recommendation does not authorize containment or account changes. Any response action requires the separate authorization and verification controls in the security design.
7. **Service evidence:** test the primary and backup contact path, record delivery and acknowledgement timestamps, and exercise the escalation process before the pilot starts.

## Go-live gate

Do not represent the service as MDR or promise 24/7 response until the coverage model has:

- A staffed internal schedule or signed and reviewed third-party coverage agreement.
- Named primary and backup escalation owners for each pilot customer.
- Tested alert delivery, acknowledgement, handoff, and failure behavior.
- Published hours, response targets, supported signals, and exclusions.
- A documented process for out-of-hours events that receives no acknowledgement.
- Separate approval and audit controls for any response action.

## Decisions still required

- Validate that the provisional weekday 09:00–17:00 customer-local window can be staffed and define holiday handling.
- Confirm the named customer primary and backup contacts, their consent, and how contact details stay current.
- Define what qualifies as critical and the acknowledgement/fallback process if neither contact responds.
- Set acknowledgement and customer-update targets after confirming staffing.
- Confirm pilot participants want a managed service; if they want software-only evaluation, rescope the service model before onboarding.

Until these decisions are approved and tested, present the product as an early-stage demo console and do not promise human monitoring coverage.
