const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const TEST_SECRET = "registration-test-secret";
const TEST_USER_ID = "507f1f77bcf86cd799439011";
process.env.SECRET_KEY = TEST_SECRET;

const { ROLES, SUPPORTED_ROLES } = require("../constants/roles");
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
          Origin: "http://localhost:3000",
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
            headers: res.headers,
            body: JSON.parse(responseBody),
          })
        );
      }
    );

    req.on("error", reject);
    req.end(requestBody);
  });

const register = async (t, payload) => {
  let createdUser;
  t.mock.method(User, "findOne", async () => null);
  t.mock.method(User, "create", async (userData) => {
    createdUser = userData;
    return { _id: TEST_USER_ID, ...userData };
  });

  const response = await postJson("/user/register", payload);
  return { createdUser, response };
};

const registrationCases = [
  {
    title: "registration without a role creates a user",
    payload: {
      name: "Test User",
      email: "user@example.com",
      password: "test-password",
    },
  },
  {
    title: "registration with an admin role still creates a user",
    payload: {
      name: "Admin Attempt",
      email: "admin-attempt@example.com",
      password: "test-password",
      role: "admin",
    },
  },
  {
    title: "registration with an arbitrary role still creates a user",
    payload: {
      name: "Arbitrary Role",
      email: "arbitrary-role@example.com",
      password: "test-password",
      role: "superuser",
    },
  },
];

for (const { title, payload } of registrationCases) {
  test(title, async (t) => {
    const { createdUser, response } = await register(t, payload);
    const responseBody = response.body;

    assert.equal(response.status, 201);
    assert.equal(
      response.headers["access-control-allow-origin"],
      "http://localhost:3000"
    );
    assert.equal(createdUser.role, ROLES.USER);
    assert.equal(responseBody.user.role, ROLES.USER);
    assert.equal(responseBody.user.id, TEST_USER_ID);
    assert.equal(responseBody.user.name, payload.name);
    assert.equal(responseBody.user.email, payload.email);
    assert.equal(Object.hasOwn(responseBody.user, "password"), false);
    assert.equal(await bcrypt.compare(payload.password, createdUser.password), true);

    const token = jwt.verify(responseBody.token, TEST_SECRET);
    assert.equal(token.email, payload.email);
    assert.equal(token.id, TEST_USER_ID);
    assert.equal(token.role, ROLES.USER);
    assert.equal(token.exp - token.iat, 3600);
  });
}

test("registration rejects an existing normalized email before hashing or creating", async (t) => {
  let queriedEmail;
  t.mock.method(User, "findOne", async ({ email }) => {
    queriedEmail = email;
    return { _id: TEST_USER_ID, email };
  });
  const create = t.mock.method(User, "create", async () => {
    throw new Error("create should not run for an existing user");
  });

  const response = await postJson("/user/register", {
    name: "Existing User",
    email: "  Existing@Example.COM ",
    password: "test-password",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "User already exists" });
  assert.equal(queriedEmail, "existing@example.com");
  assert.equal(create.mock.callCount(), 0);
});

test("registration returns a safe 500 when the database fails", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(User, "findOne", async () => {
    throw new Error("database unavailable");
  });
  t.mock.method(User, "create", async () => {
    throw new Error("create should not run after a lookup failure");
  });

  const response = await postJson("/user/register", {
    name: "Database Failure",
    email: "database-failure@example.com",
    password: "test-password",
  });

  assert.equal(response.status, 500);
  assert.equal(
    response.headers["access-control-allow-origin"],
    "http://localhost:3000"
  );
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
});

test("user model supports exactly user and admin roles with user as the default", () => {
  const rolePath = User.schema.path("role");
  assert.deepEqual(SUPPORTED_ROLES, ["user", "admin"]);
  assert.deepEqual(rolePath.enumValues, [...SUPPORTED_ROLES]);

  const defaultUser = new User({
    name: "Default User",
    email: "default@example.com",
    password: "hashed-password",
  });
  assert.equal(defaultUser.role, ROLES.USER);
  assert.equal(defaultUser.validateSync(), undefined);

  const admin = new User({
    name: "Existing Admin",
    email: "existing-admin@example.com",
    password: "hashed-password",
    role: ROLES.ADMIN,
  });
  assert.equal(admin.validateSync(), undefined);
});

test("user model rejects invalid role values before persistence", () => {
  for (const role of ["superuser", "ADMIN", ""]) {
    const user = new User({
      name: "Invalid Role",
      email: "invalid-role@example.com",
      password: "hashed-password",
      role,
    });

    const validationError = user.validateSync();
    assert.equal(validationError.errors.role.kind, "enum");
  }
});
