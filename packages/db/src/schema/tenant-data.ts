import { sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  pgEnum,
  pgPolicy,
  pgTable,
  primaryKey,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { organizationsTable } from "./organizations";

const tenantRowPolicy = sql`
  organization_id = nullif(current_setting('app.current_organization_id', true), '')::uuid
`;

export const assetTypeEnum = pgEnum("asset_type", [
  "endpoint",
  "identity",
  "cloud_resource",
]);

export const assetStatusEnum = pgEnum("asset_status", [
  "active",
  "inactive",
]);

export const assetsTable = pgTable(
  "assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    type: assetTypeEnum("type").notNull(),
    displayName: varchar("display_name", { length: 240 }).notNull(),
    externalReference: varchar("external_reference", { length: 512 }).notNull(),
    status: assetStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("assets_org_external_reference_unique").on(
      table.organizationId,
      table.externalReference,
    ),
    uniqueIndex("assets_org_id_unique").on(table.organizationId, table.id),
    index("assets_org_status_idx").on(table.organizationId, table.status),
    pgPolicy("assets_tenant_isolation", {
      for: "all",
      using: tenantRowPolicy,
      withCheck: tenantRowPolicy,
    }),
  ],
).enableRLS();

export const incidentSeverityEnum = pgEnum("incident_severity", [
  "critical",
  "high",
  "medium",
  "low",
  "informational",
]);

export const incidentStatusEnum = pgEnum("incident_status", [
  "open",
  "investigating",
  "resolved",
  "closed",
]);

export const securityIncidentsTable = pgTable(
  "security_incidents",
  {
    id: uuid("id").defaultRandom().notNull(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 240 }).notNull(),
    summary: varchar("summary", { length: 2000 }),
    severity: incidentSeverityEnum("severity").notNull(),
    status: incidentStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({
      name: "security_incidents_pkey",
      columns: [table.organizationId, table.id],
    }),
    index("security_incidents_org_status_created_idx").on(
      table.organizationId,
      table.status,
      table.createdAt,
    ),
    index("security_incidents_org_severity_idx").on(
      table.organizationId,
      table.severity,
    ),
    pgPolicy("security_incidents_tenant_isolation", {
      for: "all",
      using: tenantRowPolicy,
      withCheck: tenantRowPolicy,
    }),
  ],
).enableRLS();

export const incidentEvidenceSourceEnum = pgEnum("incident_evidence_source", [
  "security_alert",
  "endpoint_event",
  "identity_event",
  "analyst_note",
]);

export const incidentEvidenceTable = pgTable(
  "incident_evidence",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    incidentId: uuid("incident_id").notNull(),
    source: incidentEvidenceSourceEnum("source").notNull(),
    label: varchar("label", { length: 200 }).notNull(),
    sourceReference: varchar("source_reference", { length: 512 }),
    summary: varchar("summary", { length: 1000 }).notNull(),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "incident_evidence_same_org_fk",
      columns: [table.organizationId, table.incidentId],
      foreignColumns: [
        securityIncidentsTable.organizationId,
        securityIncidentsTable.id,
      ],
    }).onDelete("restrict"),
    index("incident_evidence_org_incident_observed_idx").on(
      table.organizationId,
      table.incidentId,
      table.observedAt,
    ),
    pgPolicy("incident_evidence_tenant_isolation", {
      for: "all",
      using: tenantRowPolicy,
      withCheck: tenantRowPolicy,
    }),
  ],
).enableRLS();

export type Asset = typeof assetsTable.$inferSelect;
export type SecurityIncident = typeof securityIncidentsTable.$inferSelect;
export type IncidentEvidence = typeof incidentEvidenceTable.$inferSelect;
