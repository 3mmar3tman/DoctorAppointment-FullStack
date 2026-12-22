const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "appointment-ownership-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const { app } = require("../server");

const USER_ID = "507f1f77bcf86cd799439011";
const OTHER_USER_ID = "507f1f77bcf86cd799439099";
const DOCTOR_ID = "507f1f77bcf86cd799439022";
const APPOINTMENT_ID = "507f1f77bcf86cd799439033";
const token = signToken({
  email: "user@example.com",
  id: USER_ID,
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

const request = (path, method, payload) =>
  new Promise((resolve, reject) => {
    const requestBody = payload === undefined ? null : JSON.stringify(payload);
    const req = http.request(
      `${baseUrl}${path}`,
      {
        method,
        agent: false,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(requestBody
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(requestBody),
              }
            : {}),
        },
      },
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
    req.end(requestBody || undefined);
  });

test("booking ignores a supplied owner and uses the authenticated user", async (t) => {
  let createdAppointment;
  t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  t.mock.method(Appointment, "create", async (appointment) => {
    createdAppointment = appointment;
    return appointment;
  });

  const response = await request("/appointment/bookAppointment", "POST", {
    user: OTHER_USER_ID,
    doctor: DOCTOR_ID,
    date: "2099-01-15T10:00:00.000Z",
    reason: "Consultation",
  });

  assert.equal(response.status, 201);
  assert.equal(createdAppointment.user, USER_ID);
  assert.equal(createdAppointment.doctor, DOCTOR_ID);
  assert.equal(createdAppointment.status, "pending");
});

test("appointment listing filters by the authenticated user", async (t) => {
  let query;
  t.mock.method(Appointment, "find", (filter) => {
    query = filter;
    return { populate: async () => [] };
  });

  const response = await request(
    `/appointment/getAppointments?user=${OTHER_USER_ID}`,
    "GET"
  );

  assert.equal(response.status, 200);
  assert.deepEqual(query, { user: USER_ID });
  assert.deepEqual(response.body, []);
});

test("cancellation retains both appointment and authenticated owner filters", async (t) => {
  let query;
  t.mock.method(Appointment, "findOne", async (filter) => {
    query = filter;
    return null;
  });

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 404);
  assert.deepEqual(query, { _id: APPOINTMENT_ID, user: USER_ID });
});
