const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.SECRET_KEY = "admin-appointments-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const User = require("../models/UserSchema");
const { app } = require("../server");

const USER_ID = "507f1f77bcf86cd799439011";
const DOCTOR_ID = "507f1f77bcf86cd799439022";
const APPOINTMENT_ID = "507f1f77bcf86cd799439033";

const adminToken = signToken({
  email: "admin@example.com",
  id: "507f1f77bcf86cd799439044",
  role: ROLES.ADMIN,
});
const userToken = signToken({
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

const request = (path, { method = "GET", payload, token = adminToken } = {}) =>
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

const createThenableQuery = (result) => {
  const query = {
    sortCalls: [],
    populateCalls: [],
  };
  query.sort = (value) => {
    query.sortCalls.push(value);
    return query;
  };
  query.skip = (value) => {
    query.skipValue = value;
    return query;
  };
  query.limit = (value) => {
    query.limitValue = value;
    return query;
  };
  query.populate = (...args) => {
    query.populateCalls.push(args);
    return query;
  };
  query.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  query.catch = (reject) => Promise.resolve(result).catch(reject);
  query.finally = (callback) => Promise.resolve(result).finally(callback);
  return query;
};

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

const mockListing = (t, { results = [], total = results.length } = {}) => {
  const state = { findQuery: undefined, findFilter: undefined, countFilters: [] };
  const count = t.mock.method(Appointment, "countDocuments", async (filter) => {
    state.countFilters.push(filter);
    return total;
  });
  const find = t.mock.method(Appointment, "find", (filter) => {
    state.findFilter = filter;
    state.findQuery = createThenableQuery(results);
    return state.findQuery;
  });
  return { state, count, find };
};

test("admin appointment endpoints reject unauthenticated and non-admin callers", async (t) => {
  const count = t.mock.method(Appointment, "countDocuments", async () => 0);
  const find = t.mock.method(Appointment, "find", () => createThenableQuery([]));
  const findById = t.mock.method(Appointment, "findById", async () => null);

  for (const [path, options] of [
    ["/appointment/admin/appointments", { token: null }],
    ["/appointment/admin/appointments", { token: userToken }],
    ["/appointment/admin/appointments/stats", { token: null }],
    ["/appointment/admin/appointments/stats", { token: userToken }],
    [
      `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
      { method: "PATCH", payload: { status: "confirmed" }, token: null },
    ],
    [
      `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
      { method: "PATCH", payload: { status: "confirmed" }, token: userToken },
    ],
  ]) {
    const response = await request(path, options);
    assert.ok([401, 403].includes(response.status), `${path} should be protected`);
  }

  assert.equal(count.mock.callCount(), 0);
  assert.equal(find.mock.callCount(), 0);
  assert.equal(findById.mock.callCount(), 0);
});

test("admin listing returns paginated appointments and normalizes legacy pending status", async (t) => {
  const results = [
    {
      _id: APPOINTMENT_ID,
      user: { _id: USER_ID, name: "Legacy Patient", email: "legacy@example.com" },
      doctor: { _id: DOCTOR_ID, name: "Test Doctor", specialty: "Cardiology" },
      date: "2099-01-15T00:00:00.000Z",
      reason: "Legacy consultation",
    },
    {
      _id: "507f1f77bcf86cd799439055",
      user: { _id: USER_ID, name: "Current Patient", email: "current@example.com" },
      doctor: { _id: DOCTOR_ID, name: "Test Doctor", specialty: "Cardiology" },
      date: "2099-01-16T00:00:00.000Z",
      reason: "Follow-up",
      status: "confirmed",
    },
  ];
  const { state } = mockListing(t, { results, total: 2 });

  const response = await request("/appointment/admin/appointments");

  assert.equal(response.status, 200);
  assert.equal(response.body.appointments.length, 2);
  assert.equal(response.body.appointments[0].status, "pending");
  assert.equal(response.body.appointments[1].status, "confirmed");
  assert.deepEqual(response.body.pagination, {
    page: 1,
    limit: 10,
    total: 2,
    totalPages: 1,
  });
  assert.deepEqual(state.findFilter, {});
  assert.equal(state.findQuery.skipValue, 0);
  assert.equal(state.findQuery.limitValue, 10);
  assert.deepEqual(state.findQuery.sortCalls, [{ date: -1, _id: -1 }]);
  assert.deepEqual(state.findQuery.populateCalls, [
    ["doctor"],
    ["user", "name email"],
  ]);
});

test("admin listing supports valid pagination boundaries", async (t) => {
  const { state } = mockListing(t, {
    results: [],
    total: 120,
  });

  const response = await request(
    "/appointment/admin/appointments?page=2&limit=50"
  );

  assert.equal(response.status, 200);
  assert.equal(state.findQuery.skipValue, 50);
  assert.equal(state.findQuery.limitValue, 50);
  assert.deepEqual(response.body.pagination, {
    page: 2,
    limit: 50,
    total: 120,
    totalPages: 3,
  });
});

test("admin listing rejects invalid pagination parameters before querying", async (t) => {
  const { count, find } = mockListing(t);

  for (const query of [
    "page=0",
    "page=-1",
    "page=1.5",
    "page=abc",
    "page=1000001",
    "limit=0",
    "limit=-2",
    "limit=51",
    "limit=1.5",
    "limit=abc",
    "page=",
    "limit=",
  ]) {
    const response = await request(
      `/appointment/admin/appointments?${query}`
    );

    assert.equal(response.status, 400, `${query} should be rejected`);
    assert.equal(typeof response.body.message, "string");
  }

  assert.equal(count.mock.callCount(), 0);
  assert.equal(find.mock.callCount(), 0);
});

test("admin listing filters pending results while including legacy statusless appointments", async (t) => {
  const legacyResult = {
    _id: APPOINTMENT_ID,
    user: { _id: USER_ID, name: "Legacy Patient", email: "legacy@example.com" },
    doctor: { _id: DOCTOR_ID, name: "Test Doctor", specialty: "Cardiology" },
    date: "2099-01-15T00:00:00.000Z",
    reason: "Legacy consultation",
  };
  const { state } = mockListing(t, {
    results: [legacyResult],
    total: 1,
  });

  const response = await request(
    "/appointment/admin/appointments?status=pending"
  );

  assert.equal(response.status, 200);
  assert.equal(matchesLegacyPending(state.findFilter), true);
  assert.equal(response.body.appointments[0].status, "pending");
  assert.equal(response.body.pagination.total, 1);
});

test("admin listing filters by confirmed status, doctor, and Cairo calendar date", async (t) => {
  const { state } = mockListing(t);

  const statusResponse = await request(
    "/appointment/admin/appointments?status=confirmed"
  );
  assert.equal(statusResponse.status, 200);
  assert.deepEqual(state.findFilter, { status: "confirmed" });

  const doctorResponse = await request(
    `/appointment/admin/appointments?doctor=${DOCTOR_ID}`
  );
  assert.equal(doctorResponse.status, 200);
  assert.deepEqual(state.findFilter, { doctor: DOCTOR_ID });

  const dateResponse = await request(
    "/appointment/admin/appointments?date=2099-01-15"
  );
  assert.equal(dateResponse.status, 200);
  const { $gte: start, $lt: end } = state.findFilter.date;
  assert.equal(start.toISOString(), "2099-01-14T22:00:00.000Z");
  assert.equal(end.toISOString(), "2099-01-15T22:00:00.000Z");
  const dateOnlyStored = new Date("2099-01-15T00:00:00.000Z");
  assert.equal(dateOnlyStored >= start && dateOnlyStored < end, true);

  const summerResponse = await request(
    "/appointment/admin/appointments?date=2099-07-11"
  );
  assert.equal(summerResponse.status, 200);
  assert.equal(
    state.findFilter.date.$gte.toISOString(),
    "2099-07-10T21:00:00.000Z"
  );
  assert.equal(
    state.findFilter.date.$lt.toISOString(),
    "2099-07-11T21:00:00.000Z"
  );
});

test("admin listing rejects invalid filters before querying", async (t) => {
  const { count, find } = mockListing(t);

  for (const query of [
    "status=archived",
    "status=PENDING",
    "doctor=not-an-object-id",
    "date=2099-02-30",
    "date=not-a-date",
    "status=%5Bobject%20Object%5D",
    "search=a".padEnd(120, "a"),
  ]) {
    const response = await request(
      `/appointment/admin/appointments?${query}`
    );

    assert.equal(response.status, 400, `${query} should be rejected`);
  }

  assert.equal(count.mock.callCount(), 0);
  assert.equal(find.mock.callCount(), 0);
});

test("admin listing rejects unsafe and NoSQL-style query parameters", async (t) => {
  const { count, find } = mockListing(t);

  for (const query of [
    "status[$ne]=confirmed",
    "doctor[$ne]=507f1f77bcf86cd799439099",
    "date[$gt]=2000-01-01",
    "search[$regex]=.*",
    "page[$gt]=1",
    "limit[$ne]=10",
    "__proto__[polluted]=true",
  ]) {
    const response = await request(
      `/appointment/admin/appointments?${query}`
    );

    assert.equal(response.status, 400, `${query} should be rejected`);
    assert.deepEqual(response.body, { message: "Invalid query parameters." });
  }

  assert.equal(count.mock.callCount(), 0);
  assert.equal(find.mock.callCount(), 0);
});

test("admin listing escapes search input and searches practical fields safely", async (t) => {
  let userFilter;
  let doctorFilter;
  const userDistinct = t.mock.method(User, "distinct", async (_field, filter) => {
    userFilter = filter;
    return [USER_ID];
  });
  const doctorDistinct = t.mock.method(Doctor, "distinct", async (_field, filter) => {
    doctorFilter = filter;
    return [DOCTOR_ID];
  });
  const { state } = mockListing(t, { results: [], total: 0 });

  const search = encodeURIComponent("a.*(b)+");
  const response = await request(
    `/appointment/admin/appointments?status=pending&search=${search}`
  );

  assert.equal(response.status, 200);
  assert.equal(userDistinct.mock.callCount(), 1);
  assert.equal(doctorDistinct.mock.callCount(), 1);

  const userRegex = userFilter.$or[0].name;
  const doctorRegex = doctorFilter.$or[0].name;
  assert.equal(userRegex instanceof RegExp, true);
  assert.equal(userRegex.source, "a\\.\\*\\(b\\)\\+");
  assert.equal(userRegex.flags, "i");
  assert.equal(userRegex.test("a.*(b)+"), true);
  assert.equal(userRegex.test("aaab"), false);
  assert.equal(doctorRegex.test("a.*(b)+"), true);
  assert.equal(doctorRegex.test("aaab"), false);

  assert.equal(Array.isArray(state.findFilter.$and), true);
  assert.equal(matchesLegacyPending(state.findFilter.$and[0]), true);
  const searchCondition = state.findFilter.$and[1];
  assert.equal(Array.isArray(searchCondition.$or), true);
  assert.equal(searchCondition.$or[0].reason instanceof RegExp, true);
  assert.equal(searchCondition.$or[0].reason.source, "a\\.\\*\\(b\\)\\+");
  assert.deepEqual(searchCondition.$or[1], { user: { $in: [USER_ID] } });
  assert.deepEqual(searchCondition.$or[2], { doctor: { $in: [DOCTOR_ID] } });
  assert.equal(
    searchCondition.$or.some((condition) => condition._id),
    false
  );
});

test("admin status update allows only valid lifecycle transitions", async (t) => {
  const transitions = [
    ["pending", "confirmed"],
    ["pending", "cancelled"],
    ["confirmed", "completed"],
    ["confirmed", "cancelled"],
  ];
  let currentStatus;
  let nextStatus;
  let updateFilter;
  let updateValues;
  let updateOptions;
  const updateQuery = createThenableQuery(null);
  t.mock.method(Appointment, "findById", async () => ({
    _id: APPOINTMENT_ID,
    status: currentStatus,
  }));
  t.mock.method(Appointment, "findOneAndUpdate", (filter, values, options) => {
    updateFilter = filter;
    updateValues = values;
    updateOptions = options;
    updateQuery.then = (resolve, reject) =>
      Promise.resolve({
        _id: APPOINTMENT_ID,
        user: { _id: USER_ID, name: "Patient", email: "patient@example.com" },
        doctor: { _id: DOCTOR_ID, name: "Doctor", specialty: "Cardiology" },
        reason: "Consultation",
        status: nextStatus,
      }).then(resolve, reject);
    return updateQuery;
  });

  for (const [fromStatus, toStatus] of transitions) {
    currentStatus = fromStatus;
    nextStatus = toStatus;
    const response = await request(
      `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
      { method: "PATCH", payload: { status: toStatus } }
    );

    assert.equal(response.status, 200, `${fromStatus} -> ${toStatus}`);
    assert.equal(response.body.message, "Appointment status updated successfully");
    assert.equal(response.body.appointment.status, toStatus);
    assert.equal(updateFilter._id, APPOINTMENT_ID);
    assert.equal(updateValues.$set.status, toStatus);
    assert.deepEqual(updateOptions, { new: true });
    if (fromStatus === "pending") {
      assert.equal(matchesLegacyPending(updateFilter), true);
    } else {
      assert.equal(updateFilter.status, fromStatus);
    }
    assert.deepEqual(updateQuery.populateCalls.slice(-2), [
      ["doctor"],
      ["user", "name email"],
    ]);
    updateQuery.populateCalls.length = 0;
  }
});

test("admin status update treats a legacy appointment as pending", async (t) => {
  let updateFilter;
  t.mock.method(Appointment, "findById", async () => ({
    _id: APPOINTMENT_ID,
  }));
  t.mock.method(Appointment, "findOneAndUpdate", (filter) => {
    updateFilter = filter;
    return createThenableQuery({
      _id: APPOINTMENT_ID,
      reason: "Legacy consultation",
      status: "confirmed",
    });
  });

  const response = await request(
    `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
    { method: "PATCH", payload: { status: "confirmed" } }
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.appointment.status, "confirmed");
  assert.equal(matchesLegacyPending(updateFilter), true);
});

test("admin status update rejects invalid lifecycle transitions", async (t) => {
  const invalidTransitions = [
    ["pending", "pending"],
    ["pending", "completed"],
    ["confirmed", "pending"],
    ["confirmed", "confirmed"],
    ["completed", "pending"],
    ["completed", "confirmed"],
    ["completed", "cancelled"],
    ["cancelled", "pending"],
    ["cancelled", "confirmed"],
    ["cancelled", "completed"],
  ];
  let currentStatus;
  const update = t.mock.method(Appointment, "findOneAndUpdate", () =>
    createThenableQuery(null)
  );
  t.mock.method(Appointment, "findById", async () => ({
    _id: APPOINTMENT_ID,
    status: currentStatus,
  }));

  for (const [fromStatus, toStatus] of invalidTransitions) {
    currentStatus = fromStatus;
    const response = await request(
      `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
      { method: "PATCH", payload: { status: toStatus } }
    );

    assert.equal(response.status, 409, `${fromStatus} -> ${toStatus}`);
    assert.deepEqual(response.body, {
      message: `Invalid status transition from ${fromStatus} to ${toStatus}.`,
    });
  }

  assert.equal(update.mock.callCount(), 0);
});

test("admin status update rejects invalid status values, bodies, and IDs", async (t) => {
  const findById = t.mock.method(Appointment, "findById", async () => null);

  for (const payload of [
    {},
    { status: null },
    { status: "" },
    { status: "PENDING" },
    { status: "archived" },
    { status: 42 },
    { status: { $ne: null } },
    { status: ["confirmed"] },
    [],
    null,
  ]) {
    const response = await request(
      `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
      { method: "PATCH", payload }
    );

    assert.equal(response.status, 400, JSON.stringify(payload));
    assert.equal(typeof response.body.message, "string");
  }

  const invalidId = await request(
    "/appointment/admin/appointments/not-an-object-id/status",
    { method: "PATCH", payload: { status: "confirmed" } }
  );
  assert.equal(invalidId.status, 400);
  assert.deepEqual(invalidId.body, { message: "Appointment ID is invalid." });
  assert.equal(findById.mock.callCount(), 0);
});

test("admin status update returns a safe 404 for nonexistent appointments", async (t) => {
  t.mock.method(Appointment, "findById", async () => null);

  const response = await request(
    `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
    { method: "PATCH", payload: { status: "confirmed" } }
  );

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { message: "Appointment not found" });
});

test("admin status update handles a status race with a safe conflict", async (t) => {
  t.mock.method(Appointment, "findById", async () => ({
    _id: APPOINTMENT_ID,
    status: "pending",
  }));
  t.mock.method(Appointment, "findOneAndUpdate", () =>
    createThenableQuery(null)
  );

  const response = await request(
    `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
    { method: "PATCH", payload: { status: "confirmed" } }
  );

  assert.equal(response.status, 409);
  assert.deepEqual(response.body, {
    message: "Appointment status changed. Please refresh and try again.",
  });
});

test("admin statistics count each status and include legacy appointments in pending", async (t) => {
  const countFilters = [];
  t.mock.method(Appointment, "countDocuments", async (filter) => {
    countFilters.push(filter);
    if (Object.keys(filter).length === 0) return 10;
    if (filter.$or) return 4;
    if (filter.status === "confirmed") return 2;
    if (filter.status === "completed") return 1;
    if (filter.status === "cancelled") return 3;
    return 0;
  });

  const response = await request("/appointment/admin/appointments/stats");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    total: 10,
    pending: 4,
    confirmed: 2,
    completed: 1,
    cancelled: 3,
  });
  assert.equal(matchesLegacyPending(countFilters[1]), true);
  assert.deepEqual(countFilters[2], { status: "confirmed" });
  assert.deepEqual(countFilters[3], { status: "completed" });
  assert.deepEqual(countFilters[4], { status: "cancelled" });
});

test("admin appointment database failures use safe centralized responses", async (t) => {
  t.mock.method(Appointment, "countDocuments", async () => {
    throw new Error("sensitive database details");
  });
  t.mock.method(Appointment, "findById", async () => {
    throw new Error("sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const listResponse = await request("/appointment/admin/appointments");
  const updateResponse = await request(
    `/appointment/admin/appointments/${APPOINTMENT_ID}/status`,
    { method: "PATCH", payload: { status: "confirmed" } }
  );

  for (const response of [listResponse, updateResponse]) {
    assert.equal(response.status, 500);
    assert.deepEqual(response.body, { message: "Internal Server Error" });
    assert.equal(JSON.stringify(response.body).includes("database"), false);
  }
  assert.equal(log.mock.callCount(), 2);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});
