import type { NextFunction, Request, RequestHandler, Response } from "express";

export interface VerifiedIdentity {
  issuer: string;
  subject: string;
}

/**
 * A provider adapter must validate the token signature, issuer, audience, and
 * expiry before returning identity claims. Request headers are never identity.
 */
export type TokenVerifier = (
  token: string,
) => Promise<VerifiedIdentity | null>;

function isVerifiedIdentity(value: unknown): value is VerifiedIdentity {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const identity = value as Record<string, unknown>;
  if (
    typeof identity.issuer !== "string" ||
    identity.issuer.length > 512 ||
    typeof identity.subject !== "string" ||
    identity.subject.length === 0 ||
    identity.subject.length > 255 ||
    /[\u0000-\u001f\u007f]/.test(identity.subject)
  ) {
    return false;
  }

  try {
    const issuer = new URL(identity.issuer);
    return (
      issuer.protocol === "https:" &&
      issuer.username.length === 0 &&
      issuer.password.length === 0 &&
      issuer.search.length === 0 &&
      issuer.hash.length === 0
    );
  } catch {
    return false;
  }
}

export function createAuthenticationMiddleware(
  verifyToken?: TokenVerifier,
): RequestHandler {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    if (!verifyToken) {
      req.log.warn("Authentication provider is not configured");
      res.status(503).json({ error: "Authentication is not configured" });
      return;
    }

    const authorization = req.get("authorization");
    const match =
      typeof authorization === "string"
        ? /^Bearer\s+([^\s]+)$/i.exec(authorization)
        : null;

    if (!match || match[1]!.length > 8192) {
      res.status(401).json({ error: "A valid bearer token is required" });
      return;
    }

    let identity: VerifiedIdentity | null;
    try {
      identity = await verifyToken(match[1]!);
    } catch {
      req.log.warn("Bearer token verification failed");
      res.status(401).json({ error: "A valid bearer token is required" });
      return;
    }

    if (!isVerifiedIdentity(identity)) {
      res.status(401).json({ error: "A valid bearer token is required" });
      return;
    }

    req.verifiedIdentity = Object.freeze({
      issuer: identity.issuer,
      subject: identity.subject,
    });
    next();
  };
}
