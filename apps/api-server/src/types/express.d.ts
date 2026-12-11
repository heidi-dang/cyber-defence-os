import type { VerifiedIdentity } from "../security/authentication";

declare global {
  namespace Express {
    interface Request {
      verifiedIdentity?: VerifiedIdentity;
    }
  }
}

export {};
