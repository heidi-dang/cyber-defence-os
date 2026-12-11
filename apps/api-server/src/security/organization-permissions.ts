import type { OrganizationRole } from "@workspace/db/schema";

export const organizationPermissions = [
  "organization:read",
  "organization:manage",
  "members:read",
  "members:manage",
  "incidents:read",
  "incidents:manage",
  "assets:read",
  "integrations:read",
  "integrations:manage",
  "audit:read",
] as const;

export type OrganizationPermission =
  (typeof organizationPermissions)[number];

export const rolePermissions: Record<
  OrganizationRole,
  readonly OrganizationPermission[]
> = {
  owner: [
    "organization:read",
    "organization:manage",
    "members:read",
    "members:manage",
    "incidents:read",
    "incidents:manage",
    "assets:read",
    "integrations:read",
    "integrations:manage",
    "audit:read",
  ],
  admin: [
    "organization:read",
    "members:read",
    "members:manage",
    "incidents:read",
    "incidents:manage",
    "assets:read",
    "integrations:read",
    "integrations:manage",
    "audit:read",
  ],
  analyst: [
    "organization:read",
    "incidents:read",
    "incidents:manage",
    "assets:read",
    "integrations:read",
    "audit:read",
  ],
  viewer: [
    "organization:read",
    "incidents:read",
    "assets:read",
    "integrations:read",
  ],
};

export function hasOrganizationPermission(
  role: OrganizationRole,
  permission: OrganizationPermission,
): boolean {
  return rolePermissions[role].includes(permission);
}
