import { desc, eq } from "drizzle-orm";
import type { SecurityIncident } from "@workspace/db/schema";
import type { VerifiedIdentity } from "./authentication";
import {
  withOrganizationAccess,
  type OrganizationAccessContext,
} from "./organization-access";
import { hasOrganizationPermission } from "./organization-permissions";

export type IncidentListAccessResult =
  | { kind: "forbidden"; access: OrganizationAccessContext }
  | {
      kind: "ok";
      access: OrganizationAccessContext;
      incidents: SecurityIncident[];
    };

export async function listOrganizationIncidents(
  identity: VerifiedIdentity,
  organizationId: string,
): Promise<IncidentListAccessResult | null> {
  return withOrganizationAccess(identity, organizationId, async (tx, access) => {
    if (!hasOrganizationPermission(access.role, "incidents:read")) {
      return { kind: "forbidden", access };
    }

    // Keep the organization predicate even with RLS as defense in depth.
    const [{ securityIncidentsTable }] = await Promise.all([
      import("@workspace/db/schema"),
    ]);
    const incidents = await tx
      .select()
      .from(securityIncidentsTable)
      .where(eq(securityIncidentsTable.organizationId, organizationId))
      .orderBy(desc(securityIncidentsTable.createdAt))
      .limit(50);

    return { kind: "ok", access, incidents };
  });
}
