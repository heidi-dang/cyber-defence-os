import { and, eq, sql } from "drizzle-orm";
import type { db } from "@workspace/db";
import type { OrganizationRole } from "@workspace/db/schema";
import type { VerifiedIdentity } from "./authentication";
import { rolePermissions } from "./organization-permissions";

type OrganizationTransaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export interface OrganizationAccessContext {
  organizationId: string;
  role: OrganizationRole;
  permissions: readonly string[];
}

export class TenantDatabaseSecurityNotReadyError extends Error {
  constructor() {
    super("Tenant database security is not ready");
    this.name = "TenantDatabaseSecurityNotReadyError";
  }
}

export async function withOrganizationAccess<T>(
  identity: VerifiedIdentity,
  organizationId: string,
  work: (
    tx: OrganizationTransaction,
    context: OrganizationAccessContext,
  ) => Promise<T>,
): Promise<T | null> {
  // Import the database client only after authentication and route validation.
  const [{ db }, schema] = await Promise.all([
    import("@workspace/db"),
    import("@workspace/db/schema"),
  ]);
  return db.transaction(async (tx) => {
    const securityState = await tx.execute(sql`
      SELECT
        r.rolsuper,
        r.rolbypassrls,
        c.relname,
        c.relrowsecurity,
        c.relforcerowsecurity
      FROM pg_roles r
      JOIN pg_class c
        ON c.relnamespace = 'public'::regnamespace
      WHERE r.rolname = current_user
        AND c.relname IN (
          'organizations',
          'organization_memberships',
          'organization_audit_events',
          'assets',
          'security_incidents',
          'incident_evidence'
        )
    `);
    const rows = securityState.rows as Array<{
      rolsuper: boolean;
      rolbypassrls: boolean;
      relname: string;
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
    }>;
    const expectedTables = 6;
    if (
      rows.length !== expectedTables ||
      rows.some(
        (row) =>
          row.rolsuper ||
          row.rolbypassrls ||
          !row.relrowsecurity ||
          !row.relforcerowsecurity,
      )
    ) {
      throw new TenantDatabaseSecurityNotReadyError();
    }

    await tx.execute(sql`
      select
        set_config('app.current_organization_id', ${organizationId}, true),
        set_config('app.current_actor_issuer', ${identity.issuer}, true),
        set_config('app.current_actor_subject', ${identity.subject}, true)
    `);

    const memberships = schema.organizationMembershipsTable;
    const organizations = schema.organizationsTable;
    const [membership] = await tx
      .select({ role: memberships.role })
      .from(memberships)
      .innerJoin(
        organizations,
        eq(organizations.id, memberships.organizationId),
      )
      .where(
        and(
          eq(memberships.organizationId, organizationId),
          eq(memberships.issuer, identity.issuer),
          eq(memberships.subject, identity.subject),
          eq(memberships.status, "active"),
          eq(organizations.status, "active"),
        ),
      )
      .limit(1);

    if (!membership) {
      return null;
    }

    const context: OrganizationAccessContext = {
      organizationId,
      role: membership.role,
      permissions: rolePermissions[membership.role],
    };

    return work(tx, context);
  });
}

export async function resolveOrganizationAccess(
  identity: VerifiedIdentity,
  organizationId: string,
): Promise<OrganizationAccessContext | null> {
  return withOrganizationAccess(identity, organizationId, async (_tx, context) =>
    context,
  );
}
