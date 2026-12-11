# Security Policy

## Current status

Cyber Defence OS is an early-stage prototype. The web console uses synthetic records. A backend tenant foundation exists, but sign-in is intentionally deferred, the database schema has not been applied to a production database, and no live integrations or response actions are enabled.

Do not enter credentials, customer telemetry, personal information, or secrets into the demo console or public issues.

## Reporting a vulnerability

Do not include exploit details, credentials, personal data, or customer security information in a public issue. Use GitHub's private vulnerability reporting for this repository if it is enabled. If it is unavailable, contact the repository owner through a private GitHub channel and include only the minimum information needed to reproduce the concern.

## Scope

Reports about this repository's own code are in scope. Test third-party systems or customer environments only with explicit authorization, and report findings through the affected system owner's approved process.

## Safe development requirements

Tenant routes must remain closed until a verified identity provider and database RLS are configured. Do not connect customer environments until least-privilege integration permissions, tenant isolation, evidence provenance, append-only audit logging, privacy controls, independent response authorization, human approval, outcome verification, and recovery controls are implemented and tested.
