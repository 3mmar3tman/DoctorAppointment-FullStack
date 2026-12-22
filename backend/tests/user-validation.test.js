const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");
const bcrypt = require("bcryptjs");

const TEST_SECRET = "user-validation-test-secret";
const TEST_USER_ID = "507f1f77bcf86cd799439011";
process.env.SECRET_KEY = TEST_SECRET;

const { ROLES } = require("../constants/roles");
const User = require("../models/UserSchema");
const { app } = require("../server");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const postJson = (path, payload) =>
  new Promise((resolve, reject) => {
    const requestBody = JSON.stringify(payload);
    const req = http.request(
      `${baseUrl}${path}`,
      {
        method: "POST",
        agent: false,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(requestBody),
        },
      },
      (res) => {
        let responseBody = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          responseBody += chunk;
        });
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            body: JSON.parse(responseBody),
          })
        );
      }
    );

    req.on("error", reject);
    req.end(requestBody);
  });

test("registration rejects a whitespace-only name before querying the database", async (t) => {
  const findOne = t.mock.method(User, "findOne", async () => null);

  const response = await postJson("/user/register", {
    name: "   ",
    email: "valid@example.com",
    password: "test-password",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Name is required." });
  assert.equal(findOne.mock.callCount(), 0);
});

test("registration rejects object email operators before querying the database", async (t) => {
  const findOne = t.mock.method(User, "findOne", async () => null);

  const response = await postJson("/user/register", {
    name: "Operator Attempt",
    email: { $ne: null },
    password: "test-password",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Email must be a string." });
  assert.equal(findOne.mock.callCount(), 0);
});

test("registration rejects passwords below the minimum length", async (t) => {
  const findOne = t.mock.method(User, "findOne", async () => null);

  const response = await postJson("/user/register", {
    name: "Short Password",
    email: "short@example.com",
    password: "short",
  });

  assert.equal(response.status, 400);
  assert.match(response.body.message, /at least 8 characters/);
  assert.equal(findOne.mock.callCount(), 0);
});

test("registration maps a unique-index race to the safe duplicate response", async (t) => {
  t.mock.method(User, "findOne", async () => null);
  t.mock.method(User, "create", async () => {
    const error = new Error("duplicate key details");
    error.code = 11000;
    throw error;
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await postJson("/user/register", {
    name: "Duplicate User",
    email: "duplicate@example.com",
    password: "test-password",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "User already exists" });
  assert.equal(log.mock.callCount(), 0);
});

test("registration normalizes email, trims name, and always creates a user", async (t) => {
  let queriedEmail;
  let createdUser;
  t.mock.method(User, "findOne", async ({ email }) => {
    queriedEmail = email;
    return null;
  });
  t.mock.method(User, "create", async (userData) => {
    createdUser = userData;
    return { _id: TEST_USER_ID, ...userData };
  });

  const response = await postJson("/user/register", {
    name: "  New Patient  ",
    email: "  New.User@Example.COM ",
    password: "test-password",
    role: ROLES.ADMIN,
  });

  assert.equal(response.status, 201);
  assert.equal(queriedEmail, "new.user@example.com");
  assert.equal(createdUser.name, "New Patient");
  assert.equal(createdUser.email, "new.user@example.com");
  assert.equal(createdUser.role, ROLES.USER);
  assert.equal(response.body.user.email, "new.user@example.com");
  assert.equal(response.body.user.role, ROLES.USER);
  assert.equal(Object.hasOwn(response.body.user, "password"), false);
});

test("signin rejects email operators before querying the database", async (t) => {
  const findOne = t.mock.method(User, "findOne", async () => null);

  const response = await postJson("/user/signin", {
    email: { $ne: null },
    password: "test-password",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Email must be a string." });
  assert.equal(findOne.mock.callCount(), 0);
});

test("signin rejects non-string passwords before querying the database", async (t) => {
  const findOne = t.mock.method(User, "findOne", async () => null);

  const response = await postJson("/user/signin", {
    email: "valid@example.com",
    password: { $ne: null },
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Password must be a string." });
  assert.equal(findOne.mock.callCount(), 0);
});

test("signin normalizes email and still accepts legacy short passwords", async (t) => {
  const legacyPassword = "short";
  const passwordHash = await bcrypt.hash(legacyPassword, 10);
  let queriedEmail;
  t.mock.method(User, "findOne", async ({ email }) => {
    queriedEmail = email;
    return {
      _id: TEST_USER_ID,
      name: "Legacy User",
      email: "legacy@example.com",
      password: passwordHash,
      role: ROLES.USER,
    };
  });

  const response = await postJson("/user/signin", {
    email: "  Legacy@Example.COM ",
    password: legacyPassword,
  });

  assert.equal(response.status, 201);
  assert.equal(queriedEmail, "legacy@example.com");
  assert.equal(response.body.user.email, "legacy@example.com");
  assert.equal(response.body.user.name, "Legacy User");
});

test("signin returns a safe 500 when the database fails", async (t) => {
  t.mock.method(User, "findOne", async () => {
    throw new Error("database details should stay private");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await postJson("/user/signin", {
    email: "user@example.com",
    password: "test-password",
  });

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});
