# Cyber Defence OS

An AI-assisted security operations product in early development for Australian SMBs and managed service providers (MSPs).

> **Current status: demo only.** The web console uses fictional, bundled sample records. It has no customer connections, live telemetry, authentication, or response execution. Do not use it to protect real systems or enter credentials.

## What's in this starter

- A responsive analyst console with overview, incident queue, asset and identity inventory, integration coverage, and audit views.
- Search and filters, evidence timelines, session-only demo status changes, and local analyst notes.
- Clear demo boundaries: sample records and statuses are not live signals or protection measurements; high-impact response controls are unavailable.
- A staged 24–28 week MVP roadmap in [docs/roadmap.md](docs/roadmap.md).

## Run locally

Requirements: Node.js 20.19+ and pnpm 10.26+.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Then open the local Vite URL printed in the terminal.

```sh
pnpm typecheck
pnpm build
```

## Product and security boundary

The first release is intended to integrate supported Microsoft 365/Entra signals and established endpoint-security products, then provide evidence-backed incident investigation and carefully authorized response. This repository currently implements only a synthetic-data UI prototype. Before connecting customer environments, implement and independently test authentication, tenant isolation, least-privilege integrations, audit and evidence provenance, an authorization boundary for response actions, human approval, independent outcome verification, privacy controls, and staged release/rollback safeguards.

Do not describe this prototype as an MDR service, claim 24/7 coverage, or make protection-performance claims. See the roadmap for scope exclusions, delivery stages, release gates, and open decisions.

## Repository layout

- `src/App.tsx` — demo console and synthetic fixtures
- `src/index.css` — UI theme and Tailwind styles
- `src/components/error-boundary.tsx` — render error handling
- `docs/roadmap.md` — MVP delivery plan
- `SECURITY.md` — security reporting and safe-use notes
