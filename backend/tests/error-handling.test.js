const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "error-handling-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const { app } = require("../server");

const DOCTOR_ID = "507f1f77bcf86cd799439022";
const userToken = signToken({
  email: "user@example.com",
  id: "507f1f77bcf86cd799439011",
  role: ROLES.USER,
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

const rawRequest = (path, body, headers = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      `${baseUrl}${path}`,
      {
        method: "POST",
        agent: false,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          ...headers,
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
    req.end(body);
  });

test("malformed JSON returns a safe 400 without internal details", async (t) => {
  const log = t.mock.method(console, "error", () => {});

  const response = await rawRequest(
    "/department/addDepartment",
    '{"name": "Cardiology"'
  );

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Invalid JSON body." });
  assert.equal(log.mock.callCount(), 0);
});

test("oversized JSON returns a safe 413", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const body = JSON.stringify({ name: "a".repeat(110 * 1024) });

  const response = await rawRequest("/department/addDepartment", body);

  assert.equal(response.status, 413);
  assert.deepEqual(response.body, { message: "Request body is too large." });
  assert.equal(log.mock.callCount(), 0);
});

test("Mongoose CastError values are mapped to a safe 400", async (t) => {
  t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  t.mock.method(Appointment, "create", async () => {
    const error = new Error("sensitive cast details");
    error.name = "CastError";
    throw error;
  });
  const log = t.mock.method(console, "error", () => {});
  const body = JSON.stringify({
    doctor: DOCTOR_ID,
    date: "2099-01-15",
    reason: "Consultation",
  });

  const response = await rawRequest("/appointment/bookAppointment", body, {
    Authorization: `Bearer ${userToken}`,
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Invalid request data." });
  assert.equal(log.mock.callCount(), 0);
});
