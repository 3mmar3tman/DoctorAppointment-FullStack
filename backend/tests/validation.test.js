const assert = require("node:assert/strict");
const { test } = require("node:test");

const {
  LIMITS,
  BUSINESS_TIME_ZONE,
  HttpError,
  isPlainObject,
  requireObjectBody,
  validateString,
  normalizeEmail,
  normalizeDepartmentName,
  validateEmail,
  validatePassword,
  isObjectIdString,
  validateObjectId,
  validateAppointmentStatus,
  parseInteger,
  parsePagination,
  validateNonNegativeInteger,
  parseDate,
  getCalendarDateKey,
  getCalendarDayBounds,
  isDateOnOrAfterToday,
  isDuplicateKeyError,
  escapeRegExp,
} = require("../utils/validation");

test("Request body helpers accept only plain objects", () => {
  assert.equal(isPlainObject({}), true);
  assert.equal(isPlainObject(Object.create(null)), true);

  for (const value of [
    null,
    undefined,
    [],
    "body",
    123,
    new Date(),
    Buffer.from("body"),
  ]) {
    assert.equal(isPlainObject(value), false);
    assert.throws(() => requireObjectBody(value), {
      name: "HttpError",
      statusCode: 400,
    });
  }

  const body = { name: "Test" };
  assert.equal(requireObjectBody(body), body);
});

test("String validation trims, enforces types, and applies length boundaries", () => {
  assert.equal(validateString("  Test User  ", "Name"), "Test User");
  assert.equal(
    validateString("a".repeat(LIMITS.USER_NAME_MAX), "Name", {
      maxLength: LIMITS.USER_NAME_MAX,
    }).length,
    LIMITS.USER_NAME_MAX
  );

  const invalidValues = [undefined, null, "   ", "", 42, true, {}, [], ["name"]];
  for (const value of invalidValues) {
    assert.throws(() => validateString(value, "Name"), {
      name: "HttpError",
      statusCode: 400,
    });
  }

  assert.throws(
    () =>
      validateString("a".repeat(LIMITS.USER_NAME_MAX + 1), "Name", {
        maxLength: LIMITS.USER_NAME_MAX,
      }),
    /at most 100 characters/
  );
  assert.throws(
    () => validateString("a", "Name", { minLength: 2 }),
    /at least 2 characters/
  );
  assert.equal(validateString(undefined, "Nickname", { required: false }), undefined);
});

test("Department name normalization trims and collapses whitespace", () => {
  assert.equal(
    normalizeDepartmentName("  Cardiology   Department \t Unit  "),
    "Cardiology Department Unit"
  );
  assert.equal(normalizeDepartmentName("Cardiology"), "Cardiology");
  assert.equal(normalizeDepartmentName(42), 42);
  assert.equal(normalizeDepartmentName(undefined), undefined);
});

test("Email validation normalizes case and whitespace and rejects operators", () => {
  assert.equal(normalizeEmail("  User@Example.COM "), "user@example.com");
  assert.equal(validateEmail("  User@Example.COM "), "user@example.com");
  assert.equal(validateEmail("a@b.co"), "a@b.co");

  for (const value of [
    "not-an-email",
    "user@example",
    "@example.com",
    "user@.com",
    "user name@example.com",
    `${"a".repeat(LIMITS.EMAIL_MAX)}@example.com`,
    { $ne: null },
    { email: "user@example.com" },
    ["user@example.com"],
    42,
  ]) {
    assert.throws(() => validateEmail(value), {
      name: "HttpError",
      statusCode: 400,
    });
  }
});

test("Password validation preserves password characters and enforces bounds", () => {
  assert.equal(validatePassword("test-password"), "test-password");

  const minimumPassword = "a".repeat(LIMITS.PASSWORD_MIN);
  const maximumPassword = "a".repeat(LIMITS.PASSWORD_MAX_BYTES);
  assert.equal(validatePassword(minimumPassword), minimumPassword);
  assert.equal(validatePassword(maximumPassword), maximumPassword);
  assert.equal(
    validatePassword("a".repeat(72), "Password", { minLength: 12 }).length,
    72
  );

  for (const value of [
    "short",
    "a".repeat(LIMITS.PASSWORD_MAX_BYTES + 1),
    "        ",
    null,
    undefined,
    { $ne: null },
    ["password"],
  ]) {
    assert.throws(() => validatePassword(value), {
      name: "HttpError",
      statusCode: 400,
    });
  }

  const multibytePassword = "😀".repeat(19);
  assert.ok(Buffer.byteLength(multibytePassword, "utf8") > 72);
  assert.throws(
    () => validatePassword(multibytePassword),
    /at most 72 (characters|bytes)/
  );
});

test("ObjectId validation accepts only strict 24-character hexadecimal strings", () => {
  const validId = "507f1f77bcf86cd799439011";
  assert.equal(isObjectIdString(validId), true);
  assert.equal(validateObjectId(validId), validId);

  for (const value of [
    "507f1f77bcf86cd79943901",
    "507f1f77bcf86cd7994390111",
    "507f1f77bcf86cd79943901g",
    "507f1f77bcf86cd799439011 ",
    "507f1f77bcf86",
    { $ne: null },
    507,
    null,
  ]) {
    assert.equal(isObjectIdString(value), false);
    assert.throws(() => validateObjectId(value), {
      name: "HttpError",
      statusCode: 400,
    });
  }
});

test("Integer parsing is strict and supports multipart numeric strings", () => {
  assert.equal(parseInteger(10, "Experience"), 10);
  assert.equal(parseInteger(0, "Experience"), 0);
  assert.equal(parseInteger("0", "Experience"), 0);
  assert.equal(parseInteger(" 10 ", "Experience"), 10);
  assert.equal(validateNonNegativeInteger("80", "Experience", { max: 80 }), 80);

  for (const value of [
    "1.5",
    "1e2",
    "+1",
    "",
    " ",
    "abc",
    1.5,
    NaN,
    Infinity,
    true,
    null,
    undefined,
    {},
    [],
  ]) {
    assert.throws(() => parseInteger(value, "Experience"), {
      name: "HttpError",
      statusCode: 400,
    });
  }

  assert.throws(
    () => validateNonNegativeInteger("-1", "Experience"),
    /between 0 and 80/
  );
  assert.throws(
    () => validateNonNegativeInteger(81, "Experience"),
    /between 0 and 80/
  );
});

test("Date parsing accepts strict date-only and ISO date-time values", () => {
  assert.equal(
    parseDate("2028-02-29").toISOString(),
    "2028-02-29T00:00:00.000Z"
  );
  assert.equal(
    parseDate("2027-01-15T10:00:00.000Z").toISOString(),
    "2027-01-15T10:00:00.000Z"
  );
  assert.equal(
    parseDate("2027-01-15T10:00:00+02:00").toISOString(),
    "2027-01-15T08:00:00.000Z"
  );
  assert.equal(
    parseDate("2027-01-15T10:00").toISOString(),
    "2027-01-15T10:00:00.000Z"
  );

  for (const value of [
    "2027-02-29",
    "2027-02-30",
    "2027-13-01",
    "2027-00-10",
    "2027-01-00",
    "2027-1-1",
    "2027-01-15T24:00:00Z",
    "2027-01-15T10:60:00Z",
    "2027-01-15T10:00:60Z",
    "2027-01-15T10:00:00+14:30",
    "2027-01-15T10:00:00+25:00",
    "2027-01-15 10:00:00Z",
    "",
    1700000000000,
    new Date("2027-01-15"),
    { date: "2027-01-15" },
    null,
  ]) {
    assert.throws(() => parseDate(value, "Appointment date"), {
      name: "HttpError",
      statusCode: 400,
    });
  }
});

test("Date comparison uses the Africa/Cairo calendar date", () => {
  assert.equal(BUSINESS_TIME_ZONE, "Africa/Cairo");

  // 2026-12-22 15:30 UTC is 2026-12-22 17:30 in Cairo (UTC+2).
  const now = new Date("2026-12-22T15:30:00.000Z");
  assert.equal(getCalendarDateKey(now), "2026-12-22");

  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-22"), now),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-23"), now),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21"), now),
    false
  );
  // 2026-12-21 21:59:59 UTC is 2026-12-21 23:59:59 in Cairo.
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21T23:59:59+02:00"), now),
    false
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-22T00:00:00+02:00"), now),
    true
  );
  assert.equal(isDateOnOrAfterToday(new Date("invalid"), now), false);
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-22"), new Date("invalid")),
    false
  );
});

test("Cairo midnight boundaries reject local yesterday while UTC is still yesterday", () => {
  // 2026-12-22 22:30 UTC is 2026-12-23 00:30 in Cairo (UTC+2).
  const justAfterCairoMidnight = new Date("2026-12-22T22:30:00.000Z");
  assert.equal(
    getCalendarDateKey(justAfterCairoMidnight),
    "2026-12-23"
  );

  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-23"), justAfterCairoMidnight),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-22"), justAfterCairoMidnight),
    false
  );
  assert.equal(
    isDateOnOrAfterToday(
      parseDate("2026-12-23T00:00:00+02:00"),
      justAfterCairoMidnight
    ),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(
      parseDate("2026-12-22T23:59:59+02:00"),
      justAfterCairoMidnight
    ),
    false
  );
});

test("Cairo date comparison handles Z timestamps and explicit offsets", () => {
  // 2026-12-21 22:30 UTC is 2026-12-22 00:30 in Cairo (UTC+2).
  const reference = new Date("2026-12-21T22:30:00.000Z");
  assert.equal(getCalendarDateKey(reference), "2026-12-22");

  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-22"), reference),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21"), reference),
    false
  );
  // 2026-12-21 22:00 UTC is exactly Cairo midnight on 2026-12-22.
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21T22:00:00.000Z"), reference),
    true
  );
  // 2026-12-21 21:59:59 UTC is still 2026-12-21 in Cairo.
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21T21:59:59.999Z"), reference),
    false
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-22T00:15:00+02:00"), reference),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21T23:59:59+02:00"), reference),
    false
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-12-21T18:00:00-05:00"), reference),
    true
  );
});

test("Cairo date comparison follows Egypt summer daylight saving time", () => {
  // In July, Cairo observes UTC+3: 2026-07-10 22:30 UTC is 2026-07-11 01:30 Cairo.
  const reference = new Date("2026-07-10T22:30:00.000Z");
  assert.equal(getCalendarDateKey(reference), "2026-07-11");

  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-07-11"), reference),
    true
  );
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-07-10"), reference),
    false
  );
  // 2026-07-10 20:59:59 UTC is 2026-07-10 23:59:59 Cairo.
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-07-10T20:59:59Z"), reference),
    false
  );
  // 2026-07-10 21:00 UTC is exactly Cairo midnight on 2026-07-11.
  assert.equal(
    isDateOnOrAfterToday(parseDate("2026-07-10T21:00:00Z"), reference),
    true
  );
});

test("Appointment status validation accepts only supported statuses", () => {
  for (const status of ["pending", "confirmed", "completed", "cancelled"]) {
    assert.equal(validateAppointmentStatus(status), status);
  }

  for (const status of [
    undefined,
    null,
    "",
    "PENDING",
    "archived",
    42,
    { $ne: null },
    ["pending"],
  ]) {
    assert.throws(() => validateAppointmentStatus(status), {
      name: "HttpError",
      statusCode: 400,
    });
  }
});

test("Pagination parsing applies defaults, bounds, and safe integer validation", () => {
  assert.deepEqual(parsePagination({}), { page: 1, limit: 10, skip: 0 });
  assert.deepEqual(parsePagination({ page: "3", limit: "25" }), {
    page: 3,
    limit: 25,
    skip: 50,
  });

  for (const query of [
    { page: "0" },
    { page: "-1" },
    { page: "1.5" },
    { page: "abc" },
    { page: "1000001" },
    { limit: "0" },
    { limit: "51" },
    { limit: "abc" },
    { page: { $gt: 1 } },
    { limit: ["10"] },
  ]) {
    assert.throws(() => parsePagination(query), {
      name: "HttpError",
      statusCode: 400,
    });
  }
});

test("Calendar day bounds follow Africa/Cairo winter and summer offsets", () => {
  const winter = getCalendarDayBounds("2026-12-22");
  assert.equal(winter.start.toISOString(), "2026-12-21T22:00:00.000Z");
  assert.equal(winter.end.toISOString(), "2026-12-22T22:00:00.000Z");

  const summer = getCalendarDayBounds("2026-07-11");
  assert.equal(summer.start.toISOString(), "2026-07-10T21:00:00.000Z");
  assert.equal(summer.end.toISOString(), "2026-07-11T21:00:00.000Z");

  assert.equal(getCalendarDayBounds("2027-02-30"), null);
  assert.equal(getCalendarDayBounds("not-a-date"), null);
  assert.equal(getCalendarDayBounds(null), null);
});

test("Error and regex helpers behave predictably", () => {
  const error = new HttpError(409, "Duplicate");
  assert.equal(error.statusCode, 409);
  assert.equal(error.publicMessage, "Duplicate");
  assert.equal(error.message, "Duplicate");

  assert.equal(isDuplicateKeyError({ code: 11000 }), true);
  assert.equal(isDuplicateKeyError({ code: "11000" }), true);
  assert.equal(isDuplicateKeyError({ code: 11001 }), false);
  assert.equal(isDuplicateKeyError(null), false);

  const escaped = escapeRegExp("Cardio.*(Heart)+");
  assert.equal(new RegExp(escaped, "i").test("Cardio.*(Heart)+"), true);
  assert.equal(new RegExp(escaped, "i").test("Cardiology"), false);
});
