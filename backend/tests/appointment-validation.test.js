const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "appointment-validation-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const { getCalendarDateKey } = require("../utils/validation");
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const { app } = require("../server");

const USER_ID = "507f1f77bcf86cd799439011";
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

const shiftCalendarDate = (calendarDate, days) => {
  const [year, month, day] = calendarDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
};

const request = (path, method = "GET", payload) =>
  new Promise((resolve, reject) => {
    const requestBody = payload === undefined ? null : JSON.stringify(payload);
    const headers = {
      Authorization: `Bearer ${token}`,
      ...(requestBody
        ? {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(requestBody),
          }
        : {}),
    };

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
          resolve({
            status: res.statusCode,
            body: JSON.parse(body),
          })
        );
      }
    );
    req.on("error", reject);
    req.end(requestBody || undefined);
  });

test("booking accepts valid boundary input and preserves ownership and response", async (t) => {
  const reason = "a".repeat(1000);
  let createdAppointment;
  t.mock.method(Doctor, "exists", async (query) => {
    assert.deepEqual(query, { _id: DOCTOR_ID });
    return { _id: DOCTOR_ID };
  });
  t.mock.method(Appointment, "create", async (appointment) => {
    createdAppointment = appointment;
    return appointment;
  });

  const response = await request("/appointment/bookAppointment", "POST", {
    user: "507f1f77bcf86cd799439099",
    doctor: DOCTOR_ID,
    date: "2099-01-15",
    reason,
  });

  assert.equal(response.status, 201);
  assert.equal(createdAppointment.user, USER_ID);
  assert.equal(createdAppointment.doctor, DOCTOR_ID);
  assert.equal(createdAppointment.reason, reason);
  assert.equal(createdAppointment.status, "pending");
  assert.equal(response.body.status, "pending");
  assert.equal(createdAppointment.date instanceof Date, true);
  assert.equal(
    createdAppointment.date.toISOString(),
    "2099-01-15T00:00:00.000Z"
  );
});

test("booking uses the Cairo calendar date for same-day and past-date checks", async (t) => {
  const cairoToday = getCalendarDateKey(new Date());
  const cairoYesterday = shiftCalendarDate(cairoToday, -1);
  t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  const create = t.mock.method(Appointment, "create", async (appointment) => appointment);

  const todayResponse = await request("/appointment/bookAppointment", "POST", {
    doctor: DOCTOR_ID,
    date: cairoToday,
    reason: "Same-day consultation",
  });

  assert.equal(todayResponse.status, 201);
  assert.equal(create.mock.callCount(), 1);

  const yesterdayResponse = await request("/appointment/bookAppointment", "POST", {
    doctor: DOCTOR_ID,
    date: cairoYesterday,
    reason: "Past-date consultation",
  });

  assert.equal(yesterdayResponse.status, 400);
  assert.deepEqual(yesterdayResponse.body, {
    message: "Appointment date cannot be in the past.",
  });
  assert.equal(create.mock.callCount(), 1);
});

test("booking accepts Cairo-today explicit timestamps and rejects Cairo-yesterday timestamps", async (t) => {
  const cairoToday = getCalendarDateKey(new Date());
  t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  const create = t.mock.method(Appointment, "create", async (appointment) => appointment);
  const dateAtCairoOffset = (calendarDate, time) =>
    `${calendarDate}T${time}+02:00`;

  const accepted = await request("/appointment/bookAppointment", "POST", {
    doctor: DOCTOR_ID,
    date: dateAtCairoOffset(cairoToday, "00:15:00"),
    reason: "Cairo same-day consultation",
  });
  assert.equal(accepted.status, 201);

  const rejected = await request("/appointment/bookAppointment", "POST", {
    doctor: DOCTOR_ID,
    date: dateAtCairoOffset(shiftCalendarDate(cairoToday, -1), "23:59:59"),
    reason: "Cairo past-date consultation",
  });
  assert.equal(rejected.status, 400);
  assert.deepEqual(rejected.body, {
    message: "Appointment date cannot be in the past.",
  });
  assert.equal(create.mock.callCount(), 1);
});

test("booking rejects malformed doctor IDs before database lookups", async (t) => {
  const exists = t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  const create = t.mock.method(Appointment, "create", async () => ({}));

  const response = await request("/appointment/bookAppointment", "POST", {
    doctor: "not-an-object-id",
    date: "2099-01-15",
    reason: "Consultation",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Doctor ID is invalid." });
  assert.equal(exists.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
});

test("booking rejects nonexistent doctors without creating appointments", async (t) => {
  const exists = t.mock.method(Doctor, "exists", async () => null);
  const create = t.mock.method(Appointment, "create", async () => ({}));

  const response = await request("/appointment/bookAppointment", "POST", {
    doctor: DOCTOR_ID,
    date: "2099-01-15",
    reason: "Consultation",
  });

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { message: "Doctor not found" });
  assert.equal(exists.mock.callCount(), 1);
  assert.equal(create.mock.callCount(), 0);
});

test("booking rejects invalid, malformed, and past dates", async (t) => {
  const exists = t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  const create = t.mock.method(Appointment, "create", async () => ({}));

  for (const date of [
    "2027-02-30",
    "2020-01-01",
    "2099-1-15",
    "01/15/2099",
    946684800000,
    { $gt: "2020-01-01" },
    null,
  ]) {
    const response = await request("/appointment/bookAppointment", "POST", {
      doctor: DOCTOR_ID,
      date,
      reason: "Consultation",
    });

    assert.equal(response.status, 400);
  }

  assert.equal(exists.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
});

test("booking validates reason presence, type, and maximum length", async (t) => {
  const exists = t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  const create = t.mock.method(Appointment, "create", async () => ({}));

  for (const reason of ["   ", { $ne: null }, "a".repeat(1001), null]) {
    const response = await request("/appointment/bookAppointment", "POST", {
      doctor: DOCTOR_ID,
      date: "2099-01-15",
      reason,
    });

    assert.equal(response.status, 400);
  }

  assert.equal(exists.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
});

test("booking rejects non-object request bodies safely", async (t) => {
  const exists = t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));

  const response = await request("/appointment/bookAppointment", "POST", []);

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    message: "Request body must be a valid JSON object.",
  });
  assert.equal(exists.mock.callCount(), 0);
});

test("booking persistence failures use the safe centralized 500 response", async (t) => {
  t.mock.method(Doctor, "exists", async () => ({ _id: DOCTOR_ID }));
  t.mock.method(Appointment, "create", async () => {
    throw new Error("sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await request("/appointment/bookAppointment", "POST", {
    doctor: DOCTOR_ID,
    date: "2099-01-15",
    reason: "Consultation",
  });

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});

test("cancellation rejects invalid IDs before querying the database", async (t) => {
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

test("appointment listing database failures use the safe centralized 500 response", async (t) => {
  t.mock.method(Appointment, "find", () => {
    throw new Error("sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await request("/appointment/getAppointments");

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});
