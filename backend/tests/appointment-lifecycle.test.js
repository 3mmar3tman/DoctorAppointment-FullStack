const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "appointment-lifecycle-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const { app } = require("../server");

const USER_ID = "507f1f77bcf86cd799439011";
const OTHER_USER_ID = "507f1f77bcf86cd799439099";
const DOCTOR_ID = "507f1f77bcf86cd799439022";
const APPOINTMENT_ID = "507f1f77bcf86cd799439033";

const userToken = signToken({
  email: "user@example.com",
  id: USER_ID,
  role: ROLES.USER,
});
const adminToken = signToken({
  email: "admin@example.com",
  id: "507f1f77bcf86cd799439044",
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

const request = (path, method = "GET", payload, token = userToken) =>
  new Promise((resolve, reject) => {
    const requestBody = payload === undefined ? null : JSON.stringify(payload);
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (requestBody) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(requestBody);
    }

    const req = http.request(
      `${baseUrl}${path}`,
      { method, headers, agent: false },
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

const matchesLegacyPending = (condition) =>
  Array.isArray(condition.$or) &&
  condition.$or.some((clause) => clause.status === "pending") &&
  condition.$or.some(
    (clause) =>
      clause.status &&
      Array.isArray(clause.status.$in) &&
      clause.status.$in.includes(null) &&
      clause.status.$in.includes("")
  );

test("appointment schema defaults new appointments to pending", () => {
  const appointment = new Appointment({
    user: USER_ID,
    doctor: DOCTOR_ID,
    date: "2099-01-15T00:00:00.000Z",
    reason: "Consultation",
  });

  assert.equal(appointment.validateSync(), undefined);
  assert.equal(appointment.status, "pending");
});

test("booking assigns pending status and ignores a client-supplied status", async (t) => {
  let createdAppointment;
  t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  t.mock.method(Appointment, "create", async (appointment) => {
    createdAppointment = appointment;
    return appointment;
  });

  const response = await request("/appointment/bookAppointment", "POST", {
    user: OTHER_USER_ID,
    doctor: DOCTOR_ID,
    date: "2099-01-15",
    reason: "Consultation",
    status: "completed",
  });

  assert.equal(response.status, 201);
  assert.equal(createdAppointment.user, USER_ID);
  assert.equal(createdAppointment.status, "pending");
  assert.equal(response.body.status, "pending");
});

test("patient listing normalizes legacy appointments without a status to pending", async (t) => {
  t.mock.method(Appointment, "find", () => ({
    populate: async () => [
      { _id: "legacy", user: USER_ID, doctor: DOCTOR_ID, reason: "Legacy" },
      { _id: "current", user: USER_ID, doctor: DOCTOR_ID, reason: "Current", status: "confirmed" },
    ],
  }));

  const response = await request("/appointment/getAppointments", "GET");

  assert.equal(response.status, 200);
  assert.equal(response.body[0].status, "pending");
  assert.equal(response.body[1].status, "confirmed");
});

test("patient cancellation succeeds for a pending appointment with owner and status filters", async (t) => {
  let findQuery;
  let updateFilter;
  let update;
  let updateOptions;
  t.mock.method(Appointment, "findOne", async (filter) => {
    findQuery = filter;
    return { _id: APPOINTMENT_ID, user: USER_ID, status: "pending" };
  });
  t.mock.method(Appointment, "findOneAndUpdate", async (filter, values, options) => {
    updateFilter = filter;
    update = values;
    updateOptions = options;
    return {
      _id: APPOINTMENT_ID,
      user: USER_ID,
      doctor: DOCTOR_ID,
      date: "2099-01-15T00:00:00.000Z",
      reason: "Consultation",
      status: "cancelled",
    };
  });

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.message, "Appointment cancelled successfully");
  assert.equal(response.body.appointment.status, "cancelled");
  assert.deepEqual(findQuery, { _id: APPOINTMENT_ID, user: USER_ID });
  assert.equal(updateFilter._id, APPOINTMENT_ID);
  assert.equal(updateFilter.user, USER_ID);
  assert.equal(matchesLegacyPending(updateFilter), true);
  assert.deepEqual(update, { $set: { status: "cancelled" } });
  assert.deepEqual(updateOptions, { new: true });
});

test("patient cancellation succeeds for a confirmed appointment", async (t) => {
  let updateFilter;
  t.mock.method(Appointment, "findOne", async () => ({
    _id: APPOINTMENT_ID,
    user: USER_ID,
    status: "confirmed",
  }));
  t.mock.method(Appointment, "findOneAndUpdate", async (filter) => {
    updateFilter = filter;
    return {
      _id: APPOINTMENT_ID,
      user: USER_ID,
      doctor: DOCTOR_ID,
      reason: "Consultation",
      status: "cancelled",
    };
  });

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.appointment.status, "cancelled");
  assert.equal(updateFilter.status, "confirmed");
});

test("legacy pending appointments without a status can be cancelled", async (t) => {
  let updateFilter;
  t.mock.method(Appointment, "findOne", async () => ({
    _id: APPOINTMENT_ID,
    user: USER_ID,
  }));
  t.mock.method(Appointment, "findOneAndUpdate", async (filter) => {
    updateFilter = filter;
    return {
      _id: APPOINTMENT_ID,
      user: USER_ID,
      doctor: DOCTOR_ID,
      reason: "Legacy consultation",
      status: "cancelled",
    };
  });

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.appointment.status, "cancelled");
  assert.equal(updateFilter._id, APPOINTMENT_ID);
  assert.equal(updateFilter.user, USER_ID);
  assert.equal(matchesLegacyPending(updateFilter), true);
});

test("patient cancellation rejects unauthenticated requests", async (t) => {
  const find = t.mock.method(Appointment, "findOne", async () => ({}));

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE",
    undefined,
    null
  );

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, { message: "Authentication required." });
  assert.equal(find.mock.callCount(), 0);
});

test("patient cancellation rejects non-patient roles", async (t) => {
  const find = t.mock.method(Appointment, "findOne", async () => ({}));

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE",
    undefined,
    adminToken
  );

  assert.equal(response.status, 403);
  assert.deepEqual(response.body, {
    message: "Access denied. Insufficient permissions.",
  });
  assert.equal(find.mock.callCount(), 0);
});

test("patient cancellation hides appointments owned by another patient", async (t) => {
  let findQuery;
  const update = t.mock.method(Appointment, "findOneAndUpdate", async () => ({}));
  t.mock.method(Appointment, "findOne", async (filter) => {
    findQuery = filter;
    return null;
  });

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    message: "Appointment not found or not authorized",
  });
  assert.deepEqual(findQuery, { _id: APPOINTMENT_ID, user: USER_ID });
  assert.equal(findQuery.user === OTHER_USER_ID, false);
  assert.equal(update.mock.callCount(), 0);
});

test("patient cancellation rejects completed and already cancelled appointments", async (t) => {
  let currentStatus;
  const update = t.mock.method(Appointment, "findOneAndUpdate", async () => ({}));
  t.mock.method(Appointment, "findOne", async () => ({
    _id: APPOINTMENT_ID,
    user: USER_ID,
    status: currentStatus,
  }));

  for (currentStatus of ["completed", "cancelled"]) {
    const response = await request(
      `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
      "DELETE"
    );

    assert.equal(response.status, 409);
    assert.deepEqual(response.body, {
      message: "Only pending or confirmed appointments can be cancelled.",
    });
  }

  assert.equal(update.mock.callCount(), 0);
});

test("repeated cancellation is rejected after a successful cancellation", async (t) => {
  let stored = {
    _id: APPOINTMENT_ID,
    user: USER_ID,
    doctor: DOCTOR_ID,
    reason: "Consultation",
    status: "pending",
  };
  const update = t.mock.method(
    Appointment,
    "findOneAndUpdate",
    async (_filter, values) => {
      stored = { ...stored, ...values.$set };
      return stored;
    }
  );
  t.mock.method(Appointment, "findOne", async () => stored);

  const first = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );
  const second = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(first.status, 200);
  assert.equal(second.status, 409);
  assert.deepEqual(second.body, {
    message: "Only pending or confirmed appointments can be cancelled.",
  });
  assert.equal(update.mock.callCount(), 1);
});

test("patient cancellation rejects invalid appointment IDs before querying", async (t) => {
  const find = t.mock.method(Appointment, "findOne", async () => null);
  const update = t.mock.method(Appointment, "findOneAndUpdate", async () => null);

  const response = await request(
    "/appointment/cancelAppointment/not-an-object-id",
    "DELETE"
  );

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Appointment ID is invalid." });
  assert.equal(find.mock.callCount(), 0);
  assert.equal(update.mock.callCount(), 0);
});

test("patient cancellation handles a status race with a safe conflict", async (t) => {
  t.mock.method(Appointment, "findOne", async () => ({
    _id: APPOINTMENT_ID,
    user: USER_ID,
    status: "pending",
  }));
  t.mock.method(Appointment, "findOneAndUpdate", async () => null);

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 409);
  assert.deepEqual(response.body, {
    message: "Appointment status changed. Please refresh and try again.",
  });
});

test("patient cancellation database failures use the safe centralized 500 response", async (t) => {
  t.mock.method(Appointment, "findOne", async () => {
    throw new Error("sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await request(
    `/appointment/cancelAppointment/${APPOINTMENT_ID}`,
    "DELETE"
  );

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});
