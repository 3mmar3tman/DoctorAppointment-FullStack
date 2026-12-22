const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const TEST_SECRET = "signin-test-secret";
const TEST_USER_ID = "507f1f77bcf86cd799439011";
const TEST_PASSWORD = "test-password";
process.env.SECRET_KEY = TEST_SECRET;

const { ROLES } = require("../constants/roles");
const User = require("../models/UserSchema");
const { app } = require("../server");

let server;
let baseUrl;
let passwordHash;

before(async () => {
  passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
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

const postJson = (payload) =>
  new Promise((resolve, reject) => {
    const requestBody = JSON.stringify(payload);
    const req = http.request(
      `${baseUrl}/user/signin`,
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
          resolve({ status: res.statusCode, body: JSON.parse(responseBody) })
        );
      }
    );

    req.on("error", reject);
    req.end(requestBody);
  });

const existingUser = () => ({
  _id: TEST_USER_ID,
  name: "Test User",
  email: "user@example.com",
  password: passwordHash,
  role: ROLES.USER,
});

test("signin returns a generic 401 for an unknown email", async (t) => {
  t.mock.method(User, "findOne", async () => null);

  const response = await postJson({
    email: "unknown@example.com",
    password: TEST_PASSWORD,
  });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { message: "Invalid credentials" });
});

test("signin returns the same generic 401 for an incorrect password", async (t) => {
  t.mock.method(User, "findOne", async () => existingUser());

  const response = await postJson({
    email: "user@example.com",
    password: "incorrect-password",
  });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { message: "Invalid credentials" });
});

test("successful signin preserves its response and returns a one-hour token", async (t) => {
  t.mock.method(User, "findOne", async () => existingUser());

  const response = await postJson({
    email: "user@example.com",
    password: TEST_PASSWORD,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.message, "user Logged In successfully");
  assert.deepEqual(response.body.user, {
    id: TEST_USER_ID,
    name: "Test User",
    email: "user@example.com",
    role: ROLES.USER,
  });
  assert.equal(Object.hasOwn(response.body.user, "password"), false);

  const token = jwt.verify(response.body.token, TEST_SECRET);
  assert.equal(token.email, "user@example.com");
  assert.equal(token.id, TEST_USER_ID);
  assert.equal(token.role, ROLES.USER);
  assert.equal(token.exp - token.iat, 3600);
});
