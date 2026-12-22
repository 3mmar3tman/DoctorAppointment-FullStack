const { APPOINTMENT_STATUSES } = require("../constants/appointmentStatus");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const INTEGER_PATTERN = /^-?\d+$/;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))?$/;
const BUSINESS_TIME_ZONE = "Africa/Cairo";
const calendarDateFormatters = new Map();
const timeZoneOffsetFormatters = new Map();

const LIMITS = Object.freeze({
  USER_NAME_MAX: 100,
  EMAIL_MAX: 254,
  PASSWORD_MIN: 8,
  PASSWORD_MAX_BYTES: 72,
  DOCTOR_NAME_MAX: 100,
  DOCTOR_SPECIALTY_MAX: 100,
  DOCTOR_DESCRIPTION_MAX: 5000,
  DOCTOR_EXPERIENCE_MAX: 80,
  DEPARTMENT_NAME_MAX: 100,
  DEPARTMENT_DESCRIPTION_MAX: 5000,
  APPOINTMENT_REASON_MAX: 1000,
  APPOINTMENT_PAGE_SIZE_DEFAULT: 10,
  APPOINTMENT_PAGE_SIZE_MAX: 50,
  APPOINTMENT_PAGE_MAX: 1000000,
  APPOINTMENT_SEARCH_MAX: 100,
});

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.publicMessage = message;
  }
}

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const requireObjectBody = (body) => {
  if (!isPlainObject(body)) {
    throw new HttpError(400, "Request body must be a valid JSON object.");
  }

  return body;
};

const validateString = (
  value,
  fieldName,
  {
    required = true,
    minLength = required ? 1 : 0,
    maxLength = 255,
    trim = true,
  } = {}
) => {
  if (value === undefined || value === null) {
    if (!required) return undefined;
    throw new HttpError(400, `${fieldName} is required.`);
  }

  if (typeof value !== "string") {
    throw new HttpError(400, `${fieldName} must be a string.`);
  }

  const normalized = trim ? value.trim() : value;

  if (required && normalized.trim().length === 0) {
    throw new HttpError(400, `${fieldName} is required.`);
  }

  if (normalized.length < minLength) {
    throw new HttpError(
      400,
      `${fieldName} must be at least ${minLength} characters.`
    );
  }

  if (normalized.length > maxLength) {
    throw new HttpError(
      400,
      `${fieldName} must be at most ${maxLength} characters.`
    );
  }

  return normalized;
};

const normalizeEmail = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

const normalizeDepartmentName = (value) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : value;

const validateEmail = (value, fieldName = "Email") => {
  const email = validateString(value, fieldName, {
    maxLength: LIMITS.EMAIL_MAX,
  });
  const normalizedEmail = normalizeEmail(email);

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    throw new HttpError(400, `${fieldName} must be a valid email address.`);
  }

  return normalizedEmail;
};

const validatePassword = (
  value,
  fieldName = "Password",
  {
    minLength = LIMITS.PASSWORD_MIN,
    maxBytes = LIMITS.PASSWORD_MAX_BYTES,
  } = {}
) => {
  const password = validateString(value, fieldName, {
    minLength,
    maxLength: maxBytes,
    trim: false,
  });

  if (Buffer.byteLength(password, "utf8") > maxBytes) {
    throw new HttpError(
      400,
      `${fieldName} must be at most ${maxBytes} bytes long.`
    );
  }

  return password;
};

const isObjectIdString = (value) =>
  typeof value === "string" && OBJECT_ID_PATTERN.test(value);

const validateObjectId = (value, fieldName = "ID") => {
  if (!isObjectIdString(value)) {
    throw new HttpError(400, `${fieldName} is invalid.`);
  }

  return value;
};

const parseInteger = (
  value,
  fieldName,
  { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}
) => {
  let parsed;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!INTEGER_PATTERN.test(trimmed)) {
      throw new HttpError(400, `${fieldName} must be an integer.`);
    }
    parsed = Number(trimmed);
  } else if (typeof value === "number") {
    parsed = value;
  } else {
    throw new HttpError(400, `${fieldName} must be an integer.`);
  }

  if (!Number.isSafeInteger(parsed)) {
    throw new HttpError(400, `${fieldName} must be an integer.`);
  }

  if (parsed < min || parsed > max) {
    throw new HttpError(
      400,
      `${fieldName} must be between ${min} and ${max}.`
    );
  }

  return parsed;
};

const validateNonNegativeInteger = (
  value,
  fieldName,
  { max = LIMITS.DOCTOR_EXPERIENCE_MAX } = {}
) => parseInteger(value, fieldName, { min: 0, max });

const validateAppointmentStatus = (value, fieldName = "Status") => {
  if (!APPOINTMENT_STATUSES.includes(value)) {
    throw new HttpError(
      400,
      `${fieldName} must be one of: ${APPOINTMENT_STATUSES.join(", ")}.`
    );
  }

  return value;
};

const parsePagination = (
  query = {},
  {
    defaultLimit = LIMITS.APPOINTMENT_PAGE_SIZE_DEFAULT,
    maxLimit = LIMITS.APPOINTMENT_PAGE_SIZE_MAX,
    maxPage = LIMITS.APPOINTMENT_PAGE_MAX,
  } = {}
) => {
  const page =
    query.page === undefined
      ? 1
      : parseInteger(query.page, "Page", { min: 1, max: maxPage });
  const limit =
    query.limit === undefined
      ? defaultLimit
      : parseInteger(query.limit, "Limit", { min: 1, max: maxLimit });

  return { page, limit, skip: (page - 1) * limit };
};

const parseCalendarDate = (year, month, day) => {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1900 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
};

const parseDate = (value, fieldName = "Date") => {
  if (typeof value !== "string") {
    throw new HttpError(400, `${fieldName} must be a valid date string.`);
  }

  const dateOnlyMatch = DATE_ONLY_PATTERN.exec(value);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const date = parseCalendarDate(year, month, day);

    if (!date) {
      throw new HttpError(400, `${fieldName} must be a valid calendar date.`);
    }

    return date;
  }

  const dateTimeMatch = DATE_TIME_PATTERN.exec(value);
  if (!dateTimeMatch) {
    throw new HttpError(400, `${fieldName} must be a valid date string.`);
  }

  const year = Number(dateTimeMatch[1]);
  const month = Number(dateTimeMatch[2]);
  const day = Number(dateTimeMatch[3]);
  const hour = Number(dateTimeMatch[4]);
  const minute = Number(dateTimeMatch[5]);
  const second = dateTimeMatch[6] === undefined ? 0 : Number(dateTimeMatch[6]);
  const millisecond =
    dateTimeMatch[7] === undefined
      ? 0
      : Number(dateTimeMatch[7].padEnd(3, "0"));

  if (
    !parseCalendarDate(year, month, day) ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new HttpError(400, `${fieldName} must be a valid calendar date.`);
  }

  let timestamp = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
    millisecond
  );

  const timezone = dateTimeMatch[8];
  if (timezone && timezone !== "Z") {
    const offsetHour = Number(dateTimeMatch[10]);
    const offsetMinute = Number(dateTimeMatch[11]);

    if (
      offsetHour > 14 ||
      offsetMinute > 59 ||
      (offsetHour === 14 && offsetMinute !== 0)
    ) {
      throw new HttpError(400, `${fieldName} must contain a valid timezone.`);
    }

    const offsetMilliseconds = (offsetHour * 60 + offsetMinute) * 60 * 1000;
    timestamp +=
      dateTimeMatch[9] === "+" ? -offsetMilliseconds : offsetMilliseconds;
  }

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `${fieldName} must be a valid date.`);
  }

  return date;
};

const getCalendarDateFormatter = (timeZone) => {
  let formatter = calendarDateFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    calendarDateFormatters.set(timeZone, formatter);
  }
  return formatter;
};

const getCalendarDateKey = (date, timeZone = BUSINESS_TIME_ZONE) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null;
  }

  try {
    const parts = getCalendarDateFormatter(timeZone).formatToParts(date);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    if (!year || !month || !day) {
      return null;
    }

    return `${year.padStart(4, "0")}-${month}-${day}`;
  } catch {
    return null;
  }
};

const getTimeZoneOffsetMilliseconds = (date, timeZone) => {
  let formatter = timeZoneOffsetFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    timeZoneOffsetFormatters.set(timeZone, formatter);
  }

  const parts = formatter.formatToParts(date);
  const read = (type) => Number(parts.find((part) => part.type === type)?.value);
  const zonedAsUtc = Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second")
  );
  return zonedAsUtc - Math.floor(date.getTime() / 1000) * 1000;
};

const getZonedMidnight = (year, month, day, timeZone) => {
  const utcMidnight = Date.UTC(year, month - 1, day);
  let timestamp = utcMidnight;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const offset = getTimeZoneOffsetMilliseconds(
      new Date(timestamp),
      timeZone
    );
    const adjusted = utcMidnight - offset;
    if (adjusted === timestamp) break;
    timestamp = adjusted;
  }

  return new Date(timestamp);
};

// Returns the UTC interval covering one business calendar day in the timezone.
const getCalendarDayBounds = (dateKey, timeZone = BUSINESS_TIME_ZONE) => {
  const match = typeof dateKey === "string" ? DATE_ONLY_PATTERN.exec(dateKey) : null;
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!parseCalendarDate(year, month, day)) return null;

  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  return {
    start: getZonedMidnight(year, month, day, timeZone),
    end: getZonedMidnight(
      nextDay.getUTCFullYear(),
      nextDay.getUTCMonth() + 1,
      nextDay.getUTCDate(),
      timeZone
    ),
  };
};

const isDateOnOrAfterToday = (
  date,
  referenceDate = new Date(),
  timeZone = BUSINESS_TIME_ZONE
) => {
  const appointmentDate = getCalendarDateKey(date, timeZone);
  const today = getCalendarDateKey(referenceDate, timeZone);

  if (!appointmentDate || !today) {
    return false;
  }

  return appointmentDate >= today;
};

const isDuplicateKeyError = (error) =>
  Boolean(error) && (error.code === 11000 || error.code === "11000");

const escapeRegExp = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  EMAIL_PATTERN,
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
};
