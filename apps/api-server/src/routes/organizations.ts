import {
  GetOrganizationAccessParams,
  GetOrganizationAccessResponse,
  ListOrganizationIncidentsParams,
  ListOrganizationIncidentsResponse,
} from "@workspace/api-zod";
import { Router, type IRouter } from "express";
import { createAuthenticationMiddleware } from "../security/authentication";
import { listOrganizationIncidents } from "../security/incident-access";
import {
  resolveOrganizationAccess,
  TenantDatabaseSecurityNotReadyError,
} from "../security/organization-access";

const router: IRouter = Router();
const authenticate = createAuthenticationMiddleware();

router.get(
  "/organizations/:organizationId/incidents",
  authenticate,
  async (req, res): Promise<void> => {
    const params = ListOrganizationIncidentsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid organization identifier" });
      return;
    }

    const identity = req.verifiedIdentity;
    if (!identity) {
      res.status(401).json({ error: "A valid bearer token is required" });
      return;
    }

    let result;
    try {
      result = await listOrganizationIncidents(
        identity,
        params.data.organizationId,
      );
    } catch (error) {
      if (!(error instanceof TenantDatabaseSecurityNotReadyError)) {
        req.log.error("Organization incident access check failed");
      }
      res.status(503).json({ error: "Tenant access is not configured" });
      return;
    }

    if (!result) {
      res.status(404).json({ error: "Organization access was not found" });
      return;
    }
    if (result.kind === "forbidden") {
      res.status(403).json({ error: "Incident read permission is required" });
      return;
    }

    res.json(ListOrganizationIncidentsResponse.parse(result.incidents));
  },
);

router.get(
  "/organizations/:organizationId/access",
  authenticate,
  async (req, res): Promise<void> => {
    const params = GetOrganizationAccessParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid organization identifier" });
      return;
    }

    const identity = req.verifiedIdentity;
    if (!identity) {
      res.status(401).json({ error: "A valid bearer token is required" });
      return;
    }

    let access;
    try {
      access = await resolveOrganizationAccess(
        identity,
        params.data.organizationId,
      );
    } catch (error) {
      if (!(error instanceof TenantDatabaseSecurityNotReadyError)) {
        req.log.error("Organization access check failed");
      }
      res.status(503).json({ error: "Tenant access is not configured" });
      return;
    }
    if (!access) {
      // Keep missing organizations and non-members indistinguishable.
      res.status(404).json({ error: "Organization access was not found" });
      return;
    }

    res.json(GetOrganizationAccessResponse.parse(access));
  },
);

export default router;
