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

`DATABASE_URL` is the schema-owner connection used only for development schema changes. The API must use a separate `cyber_defence_app` role. The API startup wrapper replaces the schema-owner credentials with the restricted role and removes the owner credentials from the long-running process.

Set a unique password of at least 32 characters as `CYBER_DEFENCE_APP_DB_PASSWORD` in Replit Secrets (or your local secret manager). The API and database commands do not auto-load `.env` files; `.env.example` documents the variable names only.

```sh
pnpm run db:push
```

This command is for a development database only. It applies the Drizzle schema and forces PostgreSQL row-level security on all tenant tables. Create the restricted role and its read-only grants after the schema exists:

```sql
CREATE ROLE cyber_defence_app LOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
GRANT USAGE ON SCHEMA public TO cyber_defence_app;
GRANT SELECT ON TABLE organizations, organization_memberships, security_incidents TO cyber_defence_app;
```

Then set the role password without printing it and run the API:

```sh
pnpm --filter @workspace/db run set-app-role-password
pnpm run dev:api
```

The API checks that its active role is not a superuser or `BYPASSRLS` role and that every tenant table has forced RLS before resolving organization access. If the restricted password is missing, the server can still serve health checks, but database routes remain unavailable.

The schema is not a production migration. Replit Publish does not carry custom roles or grants; create the restricted role and grants in production separately before using tenant APIs there.

## Checks

```sh
pnpm run typecheck
pnpm run test:api
pnpm run build
pnpm run replay:events
```

`pnpm --filter @workspace/api-spec run codegen` regenerates OpenAPI-derived Zod schemas and React Query hooks.

The replay harness uses synthetic fixtures only. It makes no database or network connections and exposes no HTTP ingestion route. Its batch, provenance, lag, loss, and retry counters are simulation outputs, not production telemetry or durable-queue measurements. The proposed production persistence design is documented in [docs/ingestion-design.md](docs/ingestion-design.md); it does not enable ingestion. The researched connector candidates and validation gates are in [docs/connector-shortlist.md](docs/connector-shortlist.md). The provisional pilot service model is business-hours triage with critical after-hours notification to named customer primary and backup contacts, using weekdays 09:00–17:00 in each customer's local time as a planning window; staffing, holidays, contact consent, and service targets remain open. See [docs/pilot-service-model.md](docs/pilot-service-model.md).

## Security status

Organization membership is keyed by verified identity issuer and subject. Role permissions do not include response execution. Incident queries require an active membership, set transaction-local PostgreSQL tenant context, apply an explicit organization filter, and run under forced RLS. Evidence summaries store references and brief summaries, not raw event payloads.

Authentication remains intentionally deferred. Before enabling tenant routes, integrate an organization-capable identity provider and verify token signature, issuer, audience, and expiry. Do not connect customer systems or enable response actions until tenant isolation, provisioning, audit writes, data retention, privacy review, and independent response authorization are implemented and tested. See `SECURITY.md` and `docs/roadmap.md`.
