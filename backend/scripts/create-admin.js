const readline = require("node:readline/promises");
const { Writable } = require("node:stream");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const conectDB = require("../config/db");
const { ROLES } = require("../constants/roles");
const User = require("../models/UserSchema");
const {
  EMAIL_PATTERN,
  LIMITS,
  normalizeEmail,
} = require("../utils/validation");

const MINIMUM_PASSWORD_LENGTH = 12;

class AdminProvisioningError extends Error {}

const validateAdminInput = ({ name, email, password } = {}) => {
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password.trim()
  ) {
    throw new AdminProvisioningError("Name, email, and password are required.");
  }

  const normalizedEmail = normalizeEmail(email);
  if (
    normalizedEmail.length > LIMITS.EMAIL_MAX ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    throw new AdminProvisioningError("A valid email address is required.");
  }

  if (password.length < MINIMUM_PASSWORD_LENGTH) {
    throw new AdminProvisioningError(
      `Password must be at least ${MINIMUM_PASSWORD_LENGTH} characters long.`
    );
  }

  return { name: name.trim(), email: normalizedEmail, password };
};

const createInitialAdmin = async (
  credentials,
  {
    userModel = User,
    hashPassword = (password) => bcrypt.hash(password, 10),
  } = {}
) => {
  const { name, email, password } = validateAdminInput(credentials);
  const existingAdmin = await userModel.findOne({ role: ROLES.ADMIN });

  if (existingAdmin) {
    throw new AdminProvisioningError(
      "An admin account already exists. No account was created."
    );
  }

  const existingUser = await userModel.findOne({ email });
  if (existingUser) {
    throw new AdminProvisioningError(
      "This email is already registered. No account was created."
    );
  }

  const hashedPassword = await hashPassword(password);
  const admin = await userModel.create({
    name,
    email,
    password: hashedPassword,
    role: ROLES.ADMIN,
  });

  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
};

const promptForAdminDetails = async ({
  input = process.stdin,
  output = process.stdout,
} = {}) => {
  let muted = false;
  const promptOutput = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) output.write(chunk, encoding);
      callback();
    },
  });
  const prompt = readline.createInterface({
    input,
    output: promptOutput,
    terminal: true,
  });

  try {
    const name = await prompt.question("Admin name: ");
    const email = await prompt.question("Admin email: ");

    output.write("Admin password: ");
    muted = true;
    let password;
    try {
      password = await prompt.question("");
    } finally {
      muted = false;
      output.write("\n");
    }

    return { name, email, password };
  } finally {
    prompt.close();
  }
};

const runCreateAdmin = async ({
  promptForCredentials = promptForAdminDetails,
  connect = () => conectDB({ throwOnError: true }),
  closeConnection = () => mongoose.connection.close(),
  userModel = User,
  hashPassword = (password) => bcrypt.hash(password, 10),
  output = process.stdout,
} = {}) => {
  let admin;
  try {
    const credentials = await promptForCredentials();
    validateAdminInput(credentials);
    await connect();
    admin = await createInitialAdmin(credentials, { userModel, hashPassword });
  } finally {
    await closeConnection();
  }

  output.write(`Initial admin account created for ${admin.email}.\n`);
  return admin;
};

const main = async (dependencies = {}) => {
  const errorOutput = dependencies.errorOutput || process.stderr;

  try {
    await runCreateAdmin(dependencies);
    return 0;
  } catch (error) {
    const message =
      error instanceof AdminProvisioningError
        ? error.message
        : "Admin creation failed. Check the database configuration and try again.";
    errorOutput.write(`Error: ${message}\n`);
    return 1;
  }
};

if (require.main === module) {
  main().then((exitCode) => {
    process.exitCode = exitCode;
  });
}

module.exports = {
  AdminProvisioningError,
  validateAdminInput,
  createInitialAdmin,
  promptForAdminDetails,
  runCreateAdmin,
  main,
};
