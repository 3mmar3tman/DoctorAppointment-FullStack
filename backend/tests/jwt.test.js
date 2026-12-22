const assert = require("node:assert/strict");
const { test } = require("node:test");
const jsonwebtoken = require("jsonwebtoken");

const TEST_SECRET = "jwt-test-secret";
process.env.SECRET_KEY = TEST_SECRET;

const auth = require("../auth/Middleware");
const { ROLES } = require("../constants/roles");
const {
  JWT_ALGORITHM,
  TOKEN_LIFETIME_SECONDS,
  signToken,
  verifyToken,
} = require("../utils/jwt");

const payload = {
  email: "user@example.com",
  id: "507f1f77bcf86cd799439011",
  role: ROLES.USER,
};

const createResponse = () => ({
  statusCode: null,
  body: null,
  status(statusCode) {
    this.statusCode = statusCode;
    return this;
  },
  json(responseBody) {
    this.body = responseBody;
    return this;
  },
});

const runMiddleware = (middleware, authorization) => {
  const req = { headers: {} };
  if (authorization !== undefined) req.headers.authorization = authorization;

  const res = createResponse();
  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });

  return { req, res, nextCalled };
};

test("JWT signing uses HS256, the agreed payload, and a one-hour lifetime", () => {
  const token = signToken(payload);
  const decodedToken = jsonwebtoken.decode(token, { complete: true });

  assert.equal(decodedToken.header.alg, JWT_ALGORITHM);
  assert.equal(decodedToken.payload.email, payload.email);
  assert.equal(decodedToken.payload.id, payload.id);
  assert.equal(decodedToken.payload.role, payload.role);
  assert.equal(decodedToken.payload.exp - decodedToken.payload.iat, 3600);
  assert.equal(TOKEN_LIFETIME_SECONDS, 3600);
  assert.equal(Object.hasOwn(decodedToken.payload, "iss"), false);
  assert.equal(Object.hasOwn(decodedToken.payload, "aud"), false);
});

test("JWT verification accepts a valid token", () => {
  const decodedToken = verifyToken(signToken(payload));

  assert.equal(decodedToken.email, payload.email);
  assert.equal(decodedToken.id, payload.id);
  assert.equal(decodedToken.role, payload.role);
});

test("JWT verification rejects invalid tokens and other algorithms", () => {
  const wrongSecretToken = jsonwebtoken.sign(payload, "different-test-secret", {
    algorithm: "HS256",
  });
  const differentAlgorithmToken = jsonwebtoken.sign(payload, TEST_SECRET, {
    algorithm: "HS384",
  });

  assert.throws(() => verifyToken("not-a-token"), { name: "JsonWebTokenError" });
  assert.throws(() => verifyToken(wrongSecretToken), { name: "JsonWebTokenError" });
  assert.throws(() => verifyToken(differentAlgorithmToken), {
    name: "JsonWebTokenError",
  });
});

test("JWT verification rejects expired tokens", () => {
  const expiredToken = jsonwebtoken.sign(payload, TEST_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: -1,
  });

  assert.throws(() => verifyToken(expiredToken), { name: "TokenExpiredError" });
});

test("authentication middleware returns 401 without an Authorization header", () => {
  const { res, nextCalled } = runMiddleware(auth());

  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { message: "Authentication required." });
  assert.equal(nextCalled, false);
});

test("authentication middleware returns 401 for malformed Authorization headers", () => {
  for (const authorization of [
    "Basic token",
    "Bearer",
    "Bearer ",
    "Bearer token extra",
    "token",
  ]) {
    const { res, nextCalled } = runMiddleware(auth(), authorization);

    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { message: "Authentication required." });
    assert.equal(nextCalled, false);
  }
});

test("authentication middleware returns 401 for invalid and expired Bearer tokens", () => {
  const expiredToken = jsonwebtoken.sign(payload, TEST_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: -1,
  });

  for (const token of ["not-a-token", expiredToken]) {
    const { res, nextCalled } = runMiddleware(auth(), `Bearer ${token}`);

    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { message: "Authentication required." });
    assert.equal(nextCalled, false);
  }
});

test("authentication middleware accepts a valid user token", () => {
  const { req, res, nextCalled } = runMiddleware(
    auth(),
    `Bearer ${signToken(payload)}`
  );

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, null);
  assert.equal(req.user.email, payload.email);
  assert.equal(req.user.id, payload.id);
  assert.equal(req.user.role, ROLES.USER);
});

test("admin authorization accepts an admin", () => {
  const adminToken = signToken({ ...payload, role: ROLES.ADMIN });
  const { req, res, nextCalled } = runMiddleware(
    auth(ROLES.ADMIN),
    `Bearer ${adminToken}`
  );

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, null);
  assert.equal(req.user.role, ROLES.ADMIN);
});

test("admin authorization returns 403 for an authenticated non-admin", () => {
  const { res, nextCalled } = runMiddleware(
    auth(ROLES.ADMIN),
    `Bearer ${signToken(payload)}`
  );

  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, {
    message: "Access denied. Insufficient permissions.",
  });
  assert.equal(nextCalled, false);
});
