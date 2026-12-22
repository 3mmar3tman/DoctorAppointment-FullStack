const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "admin-authorization-test-secret";

const auth = require("../auth/Middleware");
const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Doctor = require("../models/DoctorSchema");
const Departments = require("../models/DepartmentSchema");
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

const tokenFor = (role) =>
  signToken({
    email: `${role}@example.com`,
    id: "507f1f77bcf86cd799439011",
    role,
  });

const postJson = (path, payload, token) =>
  new Promise((resolve, reject) => {
    const requestBody = JSON.stringify(payload);
    const headers = {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(requestBody),
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    const req = http.request(
      `${baseUrl}${path}`,
      { method: "POST", headers, agent: false },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () =>
          resolve({ status: res.statusCode, body: JSON.parse(body) })
        );
      }
    );
    req.on("error", reject);
    req.end(requestBody);
  });

const get = (path) =>
  new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}${path}`, { agent: false }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () =>
        resolve({ status: res.statusCode, body: JSON.parse(body) })
      );
    });
    req.on("error", reject);
  });

test("doctor creation rejects unauthenticated and non-admin callers before processing", async (t) => {
  const save = t.mock.method(Doctor.prototype, "save", async function () {
    return this;
  });

  const unauthenticated = await postJson("/doctor/addDoctors", {});
  assert.equal(unauthenticated.status, 401);

  const nonAdmin = await postJson(
    "/doctor/addDoctors",
    {},
    tokenFor(ROLES.USER)
  );
  assert.equal(nonAdmin.status, 403);
  assert.equal(save.mock.callCount(), 0);

  const admin = await postJson(
    "/doctor/addDoctors",
    {},
    tokenFor(ROLES.ADMIN)
  );
  assert.equal(admin.status, 400);
  assert.equal(save.mock.callCount(), 0);
});

test("department creation rejects unauthenticated and non-admin callers", async (t) => {
  const save = t.mock.method(Departments.prototype, "save", async function () {
    return this;
  });

  const unauthenticated = await postJson("/department/addDepartment", {});
  assert.equal(unauthenticated.status, 401);

  const nonAdmin = await postJson(
    "/department/addDepartment",
    {},
    tokenFor(ROLES.USER)
  );
  assert.equal(nonAdmin.status, 403);
  assert.equal(save.mock.callCount(), 0);
});

test("department creation allows an authenticated admin and preserves its response", async (t) => {
  t.mock.method(Departments, "findOne", async () => null);
  const save = t.mock.method(Departments.prototype, "save", async function () {
    return this;
  });

  const response = await postJson(
    "/department/addDepartment",
    { name: "Cardiology", destination: "Heart care" },
    tokenFor(ROLES.ADMIN)
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.message, "Department created successfully");
  assert.equal(response.body.Departments.name, "Cardiology");
  assert.equal(save.mock.callCount(), 1);
});

test("doctor and department read routes remain public", async (t) => {
  t.mock.method(Doctor, "countDocuments", async () => 3);
  t.mock.method(Departments, "countDocuments", async () => 2);

  const doctors = await get("/doctor/count");
  const departments = await get("/department/count");

  assert.equal(doctors.status, 200);
  assert.deepEqual(doctors.body, { count: 3 });
  assert.equal(departments.status, 200);
  assert.deepEqual(departments.body, { count: 2 });
});

test("middleware factory remains compatible with existing routes", () => {
  assert.equal(typeof auth(), "function");
  assert.equal(typeof auth("admin"), "function");
});
