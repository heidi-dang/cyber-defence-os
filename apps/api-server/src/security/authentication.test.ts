import assert from "node:assert/strict";
import test from "node:test";
import type { NextFunction, Request, Response } from "express";
import {
  createAuthenticationMiddleware,
  type VerifiedIdentity,
} from "./authentication";

function createRequest(authorization?: string): Request {
  return {
    get: (name: string) =>
      name.toLowerCase() === "authorization" ? authorization : undefined,
    log: { warn: () => undefined },
    headers: {
      "x-user-id": "attacker-controlled-user",
      "x-organization-id": "attacker-controlled-organization",
    },
  } as unknown as Request;
}

function createResponse(): {
  res: Response;
  readonly statusCode: number;
  readonly body: unknown;
} {
  const result: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined,
  };
  const res = {
    status(code: number) {
      result.statusCode = code;
      return this;
    },
    json(body: unknown) {
      result.body = body;
      return this;
    },
  } as unknown as Response;

  return {
    res,
    get statusCode() {
      return result.statusCode;
    },
    get body() {
      return result.body;
    },
  };
}

test("fails closed when no token verifier is configured", async () => {
  const req = createRequest("Bearer opaque-token");
  const response = createResponse();
  let nextCalled = false;

  await createAuthenticationMiddleware()(
    req,
    response.res,
    (() => {
      nextCalled = true;
    }) as NextFunction,
  );

  assert.equal(response.statusCode, 503);
  assert.equal(nextCalled, false);
  assert.equal(req.verifiedIdentity, undefined);
});

test("rejects missing bearer tokens without calling the verifier", async () => {
  let verifierCalled = false;
  const verifier = async () => {
    verifierCalled = true;
    return null;
  };
  const req = createRequest();
  const response = createResponse();

  await createAuthenticationMiddleware(verifier)(
    req,
    response.res,
    (() => undefined) as NextFunction,
  );

  assert.equal(response.statusCode, 401);
  assert.equal(verifierCalled, false);
  assert.equal(req.verifiedIdentity, undefined);
});

test("uses verified token claims and ignores identity headers", async () => {
  const verified: VerifiedIdentity = {
    issuer: "https://identity.example.test",
    subject: "verified-subject-42",
  };
  let receivedToken = "";
  const req = createRequest("Bearer signed-token");
  const response = createResponse();
  let nextCalled = false;

  await createAuthenticationMiddleware(async (token) => {
    receivedToken = token;
    return verified;
  })(
    req,
    response.res,
    (() => {
      nextCalled = true;
    }) as NextFunction,
  );

  assert.equal(receivedToken, "signed-token");
  assert.equal(response.statusCode, 200);
  assert.equal(nextCalled, true);
  assert.deepEqual(req.verifiedIdentity, verified);
  assert.notEqual(
    req.verifiedIdentity?.subject,
    req.headers["x-user-id"],
  );
});

test("rejects malformed or insecure identity claims", async () => {
  const req = createRequest("Bearer signed-token");
  const response = createResponse();

  await createAuthenticationMiddleware(async () => ({
    issuer: "http://untrusted.example.test",
    subject: "subject",
  }))(
    req,
    response.res,
    (() => undefined) as NextFunction,
  );

  assert.equal(response.statusCode, 401);
  assert.equal(req.verifiedIdentity, undefined);
});
