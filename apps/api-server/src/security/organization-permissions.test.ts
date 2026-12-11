import assert from "node:assert/strict";
import test from "node:test";
import { hasOrganizationPermission, rolePermissions } from "./organization-permissions";

test("analysts can investigate but cannot manage memberships or integrations", () => {
  assert.equal(hasOrganizationPermission("analyst", "incidents:manage"), true);
  assert.equal(hasOrganizationPermission("analyst", "members:manage"), false);
  assert.equal(
    hasOrganizationPermission("analyst", "integrations:manage"),
    false,
  );
});

test("viewers receive read-only organization access", () => {
  assert.equal(hasOrganizationPermission("viewer", "incidents:read"), true);
  assert.equal(hasOrganizationPermission("viewer", "incidents:manage"), false);
  assert.equal(hasOrganizationPermission("viewer", "audit:read"), false);
});

test("no organization role can execute response actions", () => {
  for (const permissions of Object.values(rolePermissions)) {
    assert.equal(
      permissions.some((permission) => permission.includes("response")),
      false,
    );
  }
});
