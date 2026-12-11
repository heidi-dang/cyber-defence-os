# Cyber Defence OS

An early-stage security operations product for Australian SMBs and MSPs. The repository contains a demo web console and the first backend tenant foundations.

> **Demo boundary:** the web console still shows fictional bundled records. There is no configured sign-in provider, no live telemetry, and no response execution. Tenant API routes fail closed until authentication and database row-level security are configured. Do not enter customer data or credentials.

## Repository layout

- `src/` — React/Vite demo console
- `apps/api-server/` — Express API, security middleware, and tenant-scoped incident endpoint
- `packages/db/` — PostgreSQL/Drizzle organization, membership, asset, incident, evidence, and audit schemas
- `packages/api-spec/` — OpenAPI contract and code generation config
- `packages/api-zod/` — generated request/response validation schemas
- `packages/api-client-react/` — generated React Query API client
- `docs/roadmap.md` — staged MVP delivery plan

## Requirements

- Node.js 20.19 or newer
- pnpm 10.26 or newer
- PostgreSQL for database-backed tenant access

## Run the web console

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The Vite URL is printed in the terminal. The web console is not connected to the API yet and continues to use synthetic data.

## Run the API

In a second terminal:

```sh
PORT=8080 pnpm run dev:api
```

The API health endpoint is available at `/api/healthz`. Organization access and incident routes intentionally return `503` until a verified bearer-token provider is configured. User or organization IDs from request headers are never trusted.

## Database setup

Set `DATABASE_URL` in your shell or in the deployment secret manager. The API and database commands do not auto-load `.env` files; `.env.example` only documents the variable name and is intentionally blank.

```sh
pnpm run db:push
```

This command is for a development database only. It applies the Drizzle schema and forces PostgreSQL row-level security on all tenant tables. The API also checks that the active database role is not a superuser or `BYPASSRLS` role and that required tables have forced RLS before resolving organization access.

The schema is not a production migration. Review it, back it up, and create a proper migration and least-privilege database role before production use.

## Checks

```sh
pnpm run typecheck
pnpm run test:api
pnpm run build
```

`pnpm --filter @workspace/api-spec run codegen` regenerates OpenAPI-derived Zod schemas and React Query hooks.

## Security status

Organization membership is keyed by verified identity issuer and subject. Role permissions do not include response execution. Incident queries require an active membership, set transaction-local PostgreSQL tenant context, apply an explicit organization filter, and run under forced RLS. Evidence summaries store references and brief summaries, not raw event payloads.

Authentication remains intentionally deferred. Before enabling tenant routes, integrate an organization-capable identity provider and verify token signature, issuer, audience, and expiry. Do not connect customer systems or enable response actions until tenant isolation, provisioning, audit writes, data retention, privacy review, and independent response authorization are implemented and tested. See `SECURITY.md` and `docs/roadmap.md`.
