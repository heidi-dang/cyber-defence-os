# First Microsoft and Endpoint Connector Shortlist

**Reviewed:** 2026-12-11  
**Status:** Candidate shortlist; no vendor, tenant, or production scope is approved  
**Market focus:** Australian SMBs and MSPs

## Recommendation

1. **Microsoft identity source:** Start validation with Microsoft Entra sign-in activity through the Microsoft Graph reporting API. Keep it read-only and begin with the least-privileged confirmed permission. Treat sign-in coverage and source retention as tenant-plan dependent; the OS's 90-day retention target does not extend Microsoft's source history. Consider directory audit events as a separate follow-on after the permission matrix is reviewed.
2. **First endpoint candidate:** Validate Microsoft Defender for Business first because Microsoft positions it for businesses up to 300 users and includes it in Microsoft 365 Business Premium. Use supported read-only alert/device APIs only. Do not make Advanced Hunting a dependency, and confirm that the exact Defender for Business plan works with the chosen MSSP multi-tenant retrieval pattern before committing.
3. **MSP alternative:** Move Huntress earlier if design partners already operate it and Huntress can provide a suitably constrained integration identity. Its API exposes operational actions as well as read resources, so a broad administrator key is not an acceptable ingestion credential.
4. **Later customer-led option:** Add CrowdStrike Falcon when a pilot customer already uses it and the API scope, commercial terms, tenant delegation, and data handling have been validated.

This is a recommendation for validation, not a connector-selection decision. No API credentials have been requested and no integration has been enabled.

## Microsoft source candidates

| Candidate | Initial scope | Fit and constraints |
|---|---|---|
| **Microsoft Entra activity logs via Microsoft Graph** | Read sign-in records first; consider directory audit records separately. The sign-in API documents the application permission `AuditLog.Read.All`; avoid broader permissions unless a required field demonstrably needs them. | Microsoft documents Entra ID P1/P2 or Entra Suite as a prerequisite for Graph activity-log access. Its retention reference lists 7 days for Entra Free and 30 days for P1/P2. The sign-in API is bounded by the tenant's source-log retention and documents limited included sign-in types; verify target coverage and permissions in a test tenant. Customer admin consent is required for the app permissions. |
| **Microsoft Defender XDR alerts through Microsoft Graph Security API** | Read incidents/alerts only as a separate endpoint/security-alert feed; do not request response permissions for the first release. | Microsoft's MSSP guide describes a multitenant app, separate customer-tenant configuration and admin consent, and `SecurityAlert.Read.All` as the least-privileged permission for alert retrieval. That guide names Defender for Endpoint Plan 1/2; verify the precise supported plan and flow for each customer. |
| **Entra log streaming through Azure Event Hubs** | Consider only if Graph polling, rate limits, or source retention do not meet the agreed use case. | Microsoft lists Event Hubs as an activity-log export option. It adds Azure resource setup, event-stream operations, and separate tenant-scoped credentials. Validate cost, retention, regional processing, and MSP onboarding before choosing it over Graph. |

### Microsoft-specific validation gates

- Verify the customer's exact Entra and Defender plan, source-log retention, and permissions in a test tenant. Do not assume that a platform retention target guarantees equivalent source history.
- Check whether the 90-day automatic backfill horizon is actually available from the source API; Microsoft sign-in logs may expose less history.
- Use per-customer admin consent and tenant-bound connector identity. For production Microsoft apps, follow Microsoft's certificate or federated-credential guidance rather than a long-lived client secret where supported.
- Confirm API paging, throttling, delay, event coverage, and disconnect/revocation behavior. Do not promise complete sign-in coverage until the test confirms it.
- Keep `appliedConditionalAccessPolicies` and other higher-scope fields out of the first connector unless their added permissions are approved.

## Endpoint candidates

| Candidate | Fit | API and onboarding notes | Recommendation |
|---|---|---|---|
| **Microsoft Defender for Business / Defender for Endpoint** | Strong first SMB candidate, especially where customers already use Microsoft 365 Business Premium. Defender for Business is designed for up to 300 users and supports up to five client devices per user license; servers require an additional license. | Microsoft's supported Defender API list applies to Defender for Business, but Advanced Hunting is not included. The separate MSSP alert-retrieval article calls out Defender for Endpoint Plan 1/2, so validate the exact Business-plan multi-tenant alert path, consent, and fields in a test tenant. | **Recommended to validate first.** Start with alerts and device health; do not require hunting or response actions. |
| **Huntress Managed EDR** | Strong alternative for an MSP pilot if Huntress is already installed across its customers. | Huntress documents REST API access and signed webhooks for incident reports, escalations, platform actions, and account notices. Webhooks use Svix signatures that must be verified against the raw request body. API keys use Basic authentication and mirror the associated user's permissions; the API includes agent isolation/deletion and remediation operations as well as reads. Confirm whether a least-privilege integration identity can be used; never place a customer's broad admin key in the product. |
| **CrowdStrike Falcon** | Suitable for later pilots where a customer already runs Falcon; less compelling as the universal first SMB connector without evidence from design partners. | CrowdStrike documents OAuth2 APIs for alert and host resources. Verify customer/partner tenancy, required scopes, subscription entitlements, rate limits, commercial terms, and data-processing location before implementation. |

## Selection criteria

Score each candidate against the pilot customers rather than selecting by API breadth alone:

1. **Installed base:** Which provider is already deployed by target SMBs/MSPs?
2. **Signal value:** Which read-only events and asset/identity references can the connector actually retrieve?
3. **Entitlements:** What plan, add-on, API terms, user limit, and device limit apply?
4. **Least privilege:** Can the product receive read-only, tenant-scoped authorization and revoke it cleanly?
5. **Reliability:** Are paging, throttling, event delivery, retries, and history limits documented and testable?
6. **Data handling:** Where are credentials and telemetry processed and stored, including vendor subprocessors and regions?
7. **Operations:** Can a small MSP onboard, monitor, rotate credentials, and disconnect a customer without sharing a human administrator's credentials?

## Proposed sequence

1. Validate Entra sign-in retrieval in a licensed test tenant; record actual permissions, event coverage, source lookback, and polling limits.
2. Validate Defender for Business alerts and device inventory in a separate test tenant, including the MSSP multitenant consent path and license edge cases.
3. Interview pilot MSPs about installed endpoint products. If Huntress is materially more common, validate its integration account and webhook controls before choosing the endpoint sequence.
4. Keep CrowdStrike as a customer-led later adapter unless discovery shows it is required for the first pilot.
5. Do not add response APIs, agent isolation, remediation, or live tenant collection in this phase.

## Open decisions

- Which Microsoft license tiers are mandatory for the pilot, given source-log history and API requirements?
- Do pilot customers already use Defender for Business, Huntress, or CrowdStrike, and which one covers the largest useful share?
- Can each vendor provide a tenant-scoped, least-privilege integration identity and documented revocation path?
- Which vendor processing regions, subprocessors, and contract terms are acceptable for Australian customer telemetry?

Authentication remains deferred. This shortlist does not authorize sign-in or live integrations; connector work remains gated on trusted identity, consent, privacy review, and tenant-isolation testing.

## Official references

- [Microsoft Graph: List signIns](https://learn.microsoft.com/en-us/graph/api/signin-list?view=graph-rest-1.0)
- [Microsoft Entra: Access activity logs](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-access-activity-logs)
- [Microsoft Entra: Activity-log retention](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention)
- [Microsoft Defender: Fetch alerts from an MSSP customer tenant](https://learn.microsoft.com/en-us/defender-endpoint/api/fetch-alerts-mssp?view=o365-worldwide)
- [Microsoft Defender for Business overview](https://learn.microsoft.com/en-us/defender-business/mdb-overview)
- [Microsoft Defender for Business FAQ](https://learn.microsoft.com/en-us/defender-business/mdb-faq)
- [Supported Defender for Endpoint APIs](https://learn.microsoft.com/en-us/defender-endpoint/api/exposed-apis-list)
- [Huntress API reference](https://huntress.com/api)
- [Huntress webhook setup and signature verification](https://support.huntress.io/hc/en-us/articles/51679111552147-How-to-use-Webhooks-Integration)
- [Huntress API key guidance](https://support.huntress.io/hc/en-us/articles/4416826761235-Generating-API-Keys)
- [CrowdStrike Falcon API reference](https://developer.crowdstrike.com/api-reference/overview)
