# Security Policy

## Current status

Cyber Defence OS is an early-stage, demo-only prototype. The current app uses synthetic records and has no live integrations, customer data stores, or security response capability. Do not enter secrets, credentials, or real telemetry into this prototype.

## Reporting a vulnerability

Do not include exploit details, credentials, personal data, or customer security information in a public issue. Use GitHub's private vulnerability reporting for this repository if it is enabled. If it is unavailable, contact the repository owner through a private GitHub channel and include only the minimum information needed to reproduce the concern.

## Scope

Reports about the demo application's own code are in scope. Security findings from third-party systems or customer environments must only be tested with explicit authorization and reported to the affected system owner through their approved process.

## Safe development requirements

Live tenant connections and response actions must not be enabled until least-privilege permissions, tenant isolation, secret handling, evidence provenance, independent response authorization, human approval, outcome verification, auditability, privacy review, and recovery controls are implemented and tested.
