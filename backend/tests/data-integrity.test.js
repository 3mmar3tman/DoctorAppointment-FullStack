const assert = require("node:assert/strict");
const { test } = require("node:test");

const { ROLES } = require("../constants/roles");
const { LIMITS } = require("../utils/validation");
const User = require("../models/UserSchema");
const Doctor = require("../models/DoctorSchema");
const Department = require("../models/DepartmentSchema");
const Appointment = require("../models/AppointmentSchema");

test("User schema defines a unique indexed, normalized, validated email", () => {
  const indexes = User.schema.indexes();
  const emailIndex = indexes.find(([fields]) => fields.email === 1);
  assert.ok(emailIndex);
  assert.deepEqual(Object.keys(emailIndex[0]), ["email"]);
  assert.equal(emailIndex[1].unique, true);
  assert.equal(emailIndex[1].collation, undefined);

  const emailPath = User.schema.path("email");
  assert.equal(emailPath.options.trim, true);
  assert.equal(emailPath.options.lowercase, true);
  assert.equal(emailPath.options.required, true);
  assert.equal(emailPath.options.maxlength, LIMITS.EMAIL_MAX);
  assert.equal(Array.isArray(emailPath.options.match), true);
  assert.ok(emailPath.options.match[0] instanceof RegExp);
  assert.equal(
    emailPath.validators.some(
      ({ message }) => message === "Please provide a valid email address."
    ),
    true
  );

  assert.equal(User.schema.path("name").options.maxlength, LIMITS.USER_NAME_MAX);
  assert.equal(
    User.schema.path("password").options.minlength,
    LIMITS.PASSWORD_MIN
  );
  assert.equal(
    User.schema.path("password").options.maxlength,
    LIMITS.PASSWORD_MAX_BYTES
  );
  assert.equal(User.schema.path("role").options.default, ROLES.USER);
});

test("User schema validates required fields, email, and bounds", () => {
  const valid = new User({
    name: "  Test User  ",
    email: "  User@Example.COM ",
    password: "hashed-password",
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.name, "Test User");
  assert.equal(valid.email, "user@example.com");
  assert.equal(valid.role, ROLES.USER);

  const invalidEmail = new User({
    name: "Test User",
    email: "not-an-email",
    password: "hashed-password",
  });
  assert.equal(invalidEmail.validateSync().errors.email.name, "ValidatorError");

  const missingFields = new User({});
  const missingErrors = missingFields.validateSync().errors;
  assert.ok(missingErrors.name);
  assert.ok(missingErrors.email);
  assert.ok(missingErrors.password);

  const tooLong = new User({
    name: "a".repeat(LIMITS.USER_NAME_MAX + 1),
    email: `${"a".repeat(LIMITS.EMAIL_MAX)}@example.com`,
    password: "a".repeat(LIMITS.PASSWORD_MAX_BYTES + 1),
  });
  const tooLongErrors = tooLong.validateSync().errors;
  assert.ok(tooLongErrors.name);
  assert.ok(tooLongErrors.email);
  assert.ok(tooLongErrors.password);
});

test("Doctor schema requires complete profiles and validates experience bounds", () => {
  const valid = new Doctor({
    name: "  Test Doctor  ",
    specialty: "  Cardiology  ",
    description: "  Heart specialist  ",
    image: "doctor-test.png",
    experienceYears: 0,
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.name, "Test Doctor");
  assert.equal(valid.specialty, "Cardiology");
  assert.equal(valid.description, "Heart specialist");

  const missing = new Doctor({});
  const missingErrors = missing.validateSync().errors;
  for (const field of [
    "name",
    "specialty",
    "description",
    "image",
    "experienceYears",
  ]) {
    assert.ok(missingErrors[field], `${field} should be required`);
  }

  for (const experienceYears of [-1, 1.5, LIMITS.DOCTOR_EXPERIENCE_MAX + 1]) {
    const invalid = new Doctor({
      name: "Test Doctor",
      specialty: "Cardiology",
      description: "Heart specialist",
      image: "doctor-test.png",
      experienceYears,
    });
    assert.ok(invalid.validateSync().errors.experienceYears);
  }

  const oversizedDescription = new Doctor({
    name: "Test Doctor",
    specialty: "Cardiology",
    description: "a".repeat(LIMITS.DOCTOR_DESCRIPTION_MAX + 1),
    image: "doctor-test.png",
    experienceYears: 10,
  });
  assert.ok(oversizedDescription.validateSync().errors.description);
});

test("Department schema trims and validates names and optional fields", () => {
  const indexes = Department.schema.indexes();
  const nameIndex = indexes.find(([fields]) => fields.name === 1);
  assert.ok(nameIndex);
  assert.equal(nameIndex[1].unique, true);
  assert.deepEqual(nameIndex[1].collation, { locale: "en", strength: 2 });

  const valid = new Department({
    name: "  Cardiology  ",
    description: "  Heart care  ",
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.name, "Cardiology");
  assert.equal(valid.description, "Heart care");

  const normalized = new Department({ name: "  Heart   Care \t Unit  " });
  assert.equal(normalized.validateSync(), undefined);
  assert.equal(normalized.name, "Heart Care Unit");

  const missing = new Department({});
  assert.ok(missing.validateSync().errors.name);

  const blank = new Department({ name: "   " });
  assert.ok(blank.validateSync().errors.name);

  const oversized = new Department({
    name: "a".repeat(LIMITS.DEPARTMENT_NAME_MAX + 1),
    description: "a".repeat(LIMITS.DEPARTMENT_DESCRIPTION_MAX + 1),
  });
  const errors = oversized.validateSync().errors;
  assert.ok(errors.name);
  assert.ok(errors.description);
});

test("Appointment schema requires valid references, date, and bounded reason", () => {
  const valid = new Appointment({
    user: "507f1f77bcf86cd799439011",
    doctor: "507f1f77bcf86cd799439022",
    date: "2099-01-15T00:00:00.000Z",
    reason: "  Consultation  ",
  });
  assert.equal(valid.validateSync(), undefined);
  assert.equal(valid.reason, "Consultation");
  assert.equal(valid.status, "pending");

  for (const status of ["pending", "confirmed", "completed", "cancelled"]) {
    const appointment = new Appointment({
      user: "507f1f77bcf86cd799439011",
      doctor: "507f1f77bcf86cd799439022",
      date: "2099-01-15",
      reason: "Consultation",
      status,
    });
    assert.equal(appointment.validateSync(), undefined);
    assert.equal(appointment.status, status);
  }

  for (const status of ["archived", "PENDING", "unknown", 42, { $ne: null }]) {
    const appointment = new Appointment({
      user: "507f1f77bcf86cd799439011",
      doctor: "507f1f77bcf86cd799439022",
      date: "2099-01-15",
      reason: "Consultation",
      status,
    });
    assert.ok(appointment.validateSync().errors.status);
  }

  const missing = new Appointment({});
  const missingErrors = missing.validateSync().errors;
  for (const field of ["user", "doctor", "date", "reason"]) {
    assert.ok(missingErrors[field], `${field} should be required`);
  }

  const invalidReference = new Appointment({
    user: "not-an-object-id",
    doctor: "also-not-an-object-id",
    date: "2099-01-15",
    reason: "Consultation",
  });
  const referenceErrors = invalidReference.validateSync().errors;
  assert.ok(referenceErrors.user);
  assert.ok(referenceErrors.doctor);

  const oversizedReason = new Appointment({
    user: "507f1f77bcf86cd799439011",
    doctor: "507f1f77bcf86cd799439022",
    date: "2099-01-15",
    reason: "a".repeat(LIMITS.APPOINTMENT_REASON_MAX + 1),
  });
  assert.ok(oversizedReason.validateSync().errors.reason);
});
