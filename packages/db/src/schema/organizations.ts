import { sql } from "drizzle-orm";
import {
  index,
  pgEnum,
  pgPolicy,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const organizationStatusEnum = pgEnum("organization_status", [
  "active",
  "suspended",
]);

export const organizationRoleEnum = pgEnum("organization_role", [
  "owner",
  "admin",
  "analyst",
  "viewer",
]);

export const membershipStatusEnum = pgEnum("membership_status", [
  "active",
  "suspended",
  "revoked",
]);

export const organizationsTable = pgTable(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 63 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    status: organizationStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("organizations_slug_unique").on(table.slug),
    pgPolicy("organizations_current_tenant_select", {
      for: "select",
      using: sql`id = nullif(current_setting('app.current_organization_id', true), '')::uuid`,
    }),
  ],
).enableRLS();

export const organizationMembershipsTable = pgTable(
  "organization_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    issuer: varchar("issuer", { length: 512 }).notNull(),
    subject: varchar("subject", { length: 255 }).notNull(),
    role: organizationRoleEnum("role").notNull(),
    status: membershipStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("organization_memberships_identity_unique").on(
      table.organizationId,
      table.issuer,
      table.subject,
    ),
    index("organization_memberships_identity_idx").on(
      table.issuer,
      table.subject,
      table.status,
    ),
    pgPolicy("organization_memberships_actor_select", {
      for: "select",
      using: sql`
        organization_id = nullif(current_setting('app.current_organization_id', true), '')::uuid
        and issuer = current_setting('app.current_actor_issuer', true)
        and subject = current_setting('app.current_actor_subject', true)
        and status = 'active'
      `,
    }),
  ],
).enableRLS();

export const auditOutcomeEnum = pgEnum("audit_outcome", [
  "allowed",
  "denied",
  "error",
]);

export const organizationAuditEventsTable = pgTable(
  "organization_audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    actorIssuer: varchar("actor_issuer", { length: 512 }).notNull(),
    actorSubject: varchar("actor_subject", { length: 255 }).notNull(),
    action: varchar("action", { length: 128 }).notNull(),
    resourceType: varchar("resource_type", { length: 128 }).notNull(),
    resourceId: varchar("resource_id", { length: 255 }),
    outcome: auditOutcomeEnum("outcome").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("organization_audit_events_org_time_idx").on(
      table.organizationId,
      table.occurredAt,
    ),
    pgPolicy("organization_audit_events_tenant_select", {
      for: "select",
      using: sql`organization_id = nullif(current_setting('app.current_organization_id', true), '')::uuid`,
    }),
    pgPolicy("organization_audit_events_actor_insert", {
      for: "insert",
      withCheck: sql`
        organization_id = nullif(current_setting('app.current_organization_id', true), '')::uuid
        and actor_issuer = current_setting('app.current_actor_issuer', true)
        and actor_subject = current_setting('app.current_actor_subject', true)
      `,
    }),
  ],
).enableRLS();

export type Organization = typeof organizationsTable.$inferSelect;
export type OrganizationMembership =
  typeof organizationMembershipsTable.$inferSelect;
export type OrganizationAuditEvent =
  typeof organizationAuditEventsTable.$inferSelect;
export type OrganizationRole =
  (typeof organizationRoleEnum.enumValues)[number];
