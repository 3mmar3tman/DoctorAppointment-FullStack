const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "department-validation-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Departments = require("../models/DepartmentSchema");
const { app } = require("../server");

const adminToken = signToken({
  email: "admin@example.com",
  id: "507f1f77bcf86cd799439011",
  role: ROLES.ADMIN,
});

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

const mockNoExistingDepartment = (t) =>
  t.mock.method(Departments, "findOne", async () => null);

const postJson = (payload, token = adminToken) =>
  new Promise((resolve, reject) => {
    const requestBody = JSON.stringify(payload);
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(requestBody),
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const req = http.request(
      `${baseUrl}/department/addDepartment`,
      { method: "POST", headers, agent: false },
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

test("department creation rejects invalid names before saving", async (t) => {
  const save = t.mock.method(Departments.prototype, "save", async function () {
    return this;
  });

  const cases = [
    [{}, /Name is required/],
    [{ name: "   " }, /Name is required/],
    [{ name: 42 }, /Name must be a string/],
    [{ name: ["Cardiology"] }, /Name must be a string/],
    [{ name: { $ne: null } }, /Name must be a string/],
    [{ name: "a".repeat(101) }, /at most 100 characters/],
  ];

  for (const [payload, messagePattern] of cases) {
    const response = await postJson(payload);
    assert.equal(response.status, 400);
    assert.match(response.body.message, messagePattern);
  }

  assert.equal(save.mock.callCount(), 0);
});

test("department creation trims names and ignores unsupported destination input", async (t) => {
  let lookupQuery;
  t.mock.method(Departments, "findOne", async (query) => {
    lookupQuery = query;
    return null;
  });
  const savedDepartments = [];
  t.mock.method(Departments.prototype, "save", async function () {
    savedDepartments.push(this);
    return this;
  });

  const response = await postJson({
    name: "  Cardiology  ",
    destination: "Heart care",
    description: "Ignored by the current create contract",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.message, "Department created successfully");
  assert.equal(response.body.Departments.name, "Cardiology");
  assert.equal(lookupQuery.name.$regex.test("Cardiology"), true);
  assert.equal(lookupQuery.name.$regex.test("cardiology"), true);
  assert.equal(lookupQuery.name.$regex.test("Cardiology Unit"), false);
  assert.equal(savedDepartments.length, 1);
  assert.equal(savedDepartments[0].name, "Cardiology");
  assert.equal(savedDepartments[0].destination, undefined);
  assert.equal(savedDepartments[0].description, undefined);
});

test("department creation normalizes whitespace consistently before lookup and save", async (t) => {
  let lookupQuery;
  t.mock.method(Departments, "findOne", async (query) => {
    lookupQuery = query;
    return null;
  });
  const savedDepartments = [];
  t.mock.method(Departments.prototype, "save", async function () {
    savedDepartments.push(this);
    return this;
  });

  const response = await postJson({ name: "  Heart   Care \t Unit  " });

  assert.equal(response.status, 201);
  assert.equal(response.body.Departments.name, "Heart Care Unit");
  assert.equal(lookupQuery.name.$regex.test("heart care unit"), true);
  assert.equal(savedDepartments[0].name, "Heart Care Unit");
});

test("department creation rejects case-insensitive and whitespace duplicates with 409", async (t) => {
  const lookupQueries = [];
  const existingNames = ["Cardiology", "Heart Care Unit"];

  t.mock.method(Departments, "findOne", async (query) => {
    lookupQueries.push(query);
    const regex = query.name.$regex;
    const match = existingNames.find((existingName) => regex.test(existingName));
    return match ? { _id: "507f1f77bcf86cd799439044", name: match } : null;
  });
  const save = t.mock.method(Departments.prototype, "save", async function () {
    return this;
  });

  for (const name of [
    "cardiology",
    "CARDIOLOGY",
    "  cArDiOlOgY  ",
    "heart   care unit",
    "  HEART CARE UNIT  ",
  ]) {
    const response = await postJson({ name });

    assert.equal(response.status, 409);
    assert.deepEqual(response.body, { message: "Department already exists" });
  }

  assert.equal(lookupQueries.length, 5);
  assert.equal(save.mock.callCount(), 0);
});

test("department creation maps duplicate-key failures to a safe 409", async (t) => {
  mockNoExistingDepartment(t);
  t.mock.method(Departments.prototype, "save", async () => {
    const error = new Error("duplicate key details");
    error.code = 11000;
    throw error;
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await postJson({ name: "Cardiology" });

  assert.equal(response.status, 409);
  assert.deepEqual(response.body, {
    message: "A record with these details already exists.",
  });
  assert.equal(log.mock.callCount(), 0);
});

test("department validation errors are mapped to a safe 400", async (t) => {
  mockNoExistingDepartment(t);
  t.mock.method(Departments.prototype, "save", async () => {
    const error = new Error("validation details");
    error.name = "ValidationError";
    throw error;
  });

  const response = await postJson({ name: "Cardiology" });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Invalid request data." });
});

test("department duplicate lookup failures use the safe centralized 500 response", async (t) => {
  t.mock.method(Departments, "findOne", async () => {
    throw new Error("sensitive database lookup details");
  });
  const save = t.mock.method(Departments.prototype, "save", async function () {
    return this;
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await postJson({ name: "Cardiology" });

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(save.mock.callCount(), 0);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});

test("department persistence failures use the safe centralized 500 response", async (t) => {
  mockNoExistingDepartment(t);
  t.mock.method(Departments.prototype, "save", async () => {
    throw new Error("sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await postJson({ name: "Cardiology" });

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});
