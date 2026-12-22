const assert = require("node:assert/strict");
const { PassThrough } = require("node:stream");
const { test } = require("node:test");
const bcrypt = require("bcryptjs");

const { ROLES } = require("../constants/roles");
const {
  createInitialAdmin,
  promptForAdminDetails,
  main,
} = require("../scripts/create-admin");

const TEST_ADMIN_ID = "507f1f77bcf86cd799439012";
const TEST_PASSWORD = "long-test-password";
const TEST_HASH = "test-hash-not-for-output";

const validCredentials = () => ({
  name: "Test Admin",
  email: "admin@example.com",
  password: TEST_PASSWORD,
});

const createHarness = (credentials = validCredentials(), overrides = {}) => {
  const state = {
    output: "",
    errorOutput: "",
    connections: 0,
    closures: 0,
    createdUser: null,
    queries: [],
  };
  const dependencies = {
    promptForCredentials: async () => credentials,
    connect: async () => {
      state.connections += 1;
    },
    closeConnection: async () => {
      state.closures += 1;
    },
    userModel: {
      findOne: async (query) => {
        state.queries.push(query);
        return null;
      },
      create: async (userData) => {
        state.createdUser = userData;
        return { _id: TEST_ADMIN_ID, ...userData };
      },
    },
    hashPassword: async () => TEST_HASH,
    output: {
      write(chunk) {
        state.output += chunk;
      },
    },
    errorOutput: {
      write(chunk) {
        state.errorOutput += chunk;
      },
    },
    ...overrides,
  };

  return { state, dependencies };
};

test("CLI creates an initial admin without printing the password or hash and closes the database", async () => {
  const { state, dependencies } = createHarness();

  const exitCode = await main(dependencies);

  assert.equal(exitCode, 0);
  assert.deepEqual(state.queries, [
    { role: ROLES.ADMIN },
    { email: "admin@example.com" },
  ]);
  assert.equal(state.createdUser.role, ROLES.ADMIN);
  assert.equal(state.createdUser.password, TEST_HASH);
  assert.equal(state.output.includes(TEST_PASSWORD), false);
  assert.equal(state.output.includes(TEST_HASH), false);
  assert.equal(state.output.includes("admin@example.com"), true);
  assert.equal(state.errorOutput, "");
  assert.equal(state.closures, 1);
});

test("admin creation hashes the password with bcrypt cost 10 and returns no password", async () => {
  let createdUser;
  const admin = await createInitialAdmin(validCredentials(), {
    userModel: {
      findOne: async () => null,
      create: async (userData) => {
        createdUser = userData;
        return { _id: TEST_ADMIN_ID, ...userData };
      },
    },
  });

  assert.equal(createdUser.role, ROLES.ADMIN);
  assert.notEqual(createdUser.password, TEST_PASSWORD);
  assert.equal(bcrypt.getRounds(createdUser.password), 10);
  assert.equal(await bcrypt.compare(TEST_PASSWORD, createdUser.password), true);
  assert.deepEqual(admin, {
    id: TEST_ADMIN_ID,
    name: "Test Admin",
    email: "admin@example.com",
    role: ROLES.ADMIN,
  });
  assert.equal(Object.hasOwn(admin, "password"), false);
});

test("admin creation normalizes email consistently with public registration", async () => {
  const queries = [];
  let createdUser;
  const admin = await createInitialAdmin(
    {
      name: "  Test Admin  ",
      email: "  Admin@Example.COM ",
      password: TEST_PASSWORD,
    },
    {
      userModel: {
        findOne: async (query) => {
          queries.push(query);
          return null;
        },
        create: async (userData) => {
          createdUser = userData;
          return { _id: TEST_ADMIN_ID, ...userData };
        },
      },
      hashPassword: async () => TEST_HASH,
    }
  );

  assert.deepEqual(queries, [
    { role: ROLES.ADMIN },
    { email: "admin@example.com" },
  ]);
  assert.equal(createdUser.name, "Test Admin");
  assert.equal(createdUser.email, "admin@example.com");
  assert.equal(admin.email, "admin@example.com");
});

test("an existing admin prevents another admin and closes the database", async () => {
  let createCalled = false;
  let hashCalled = false;
  const { state, dependencies } = createHarness(validCredentials(), {
    userModel: {
      findOne: async () => ({ _id: TEST_ADMIN_ID, role: ROLES.ADMIN }),
      create: async () => {
        createCalled = true;
      },
    },
    hashPassword: async () => {
      hashCalled = true;
    },
  });

  const exitCode = await main(dependencies);

  assert.equal(exitCode, 1);
  assert.equal(createCalled, false);
  assert.equal(hashCalled, false);
  assert.equal(state.createdUser, null);
  assert.match(state.errorOutput, /admin account already exists/);
  assert.equal(state.closures, 1);
});

test("an existing regular user with the requested email prevents admin creation", async () => {
  const existingUserHash = "existing-user-sensitive-hash";
  let createCalled = false;
  let hashCalled = false;
  const { state, dependencies } = createHarness(validCredentials(), {
    userModel: {
      findOne: async (query) => {
        if (query.role === ROLES.ADMIN) return null;
        if (query.email === "admin@example.com") {
          return {
            _id: "507f1f77bcf86cd799439013",
            email: "admin@example.com",
            password: existingUserHash,
            role: ROLES.USER,
          };
        }
        return null;
      },
      create: async () => {
        createCalled = true;
      },
    },
    hashPassword: async () => {
      hashCalled = true;
    },
  });

  const exitCode = await main(dependencies);

  assert.equal(exitCode, 1);
  assert.equal(createCalled, false);
  assert.equal(hashCalled, false);
  assert.equal(state.createdUser, null);
  assert.match(state.errorOutput, /email is already registered/);
  assert.equal(state.errorOutput.includes("admin@example.com"), false);
  assert.equal(state.errorOutput.includes(TEST_PASSWORD), false);
  assert.equal(state.errorOutput.includes(TEST_HASH), false);
  assert.equal(state.errorOutput.includes(existingUserHash), false);
  assert.equal(state.closures, 1);
});

test("invalid email is rejected before connecting and the database is closed", async () => {
  const { state, dependencies } = createHarness({
    ...validCredentials(),
    email: "not-an-email",
  });

  const exitCode = await main(dependencies);

  assert.equal(exitCode, 1);
  assert.match(state.errorOutput, /valid email address/);
  assert.equal(state.connections, 0);
  assert.equal(state.createdUser, null);
  assert.equal(state.closures, 1);
});

test("a password shorter than 12 characters is rejected", async () => {
  const { state, dependencies } = createHarness({
    ...validCredentials(),
    password: "short",
  });

  const exitCode = await main(dependencies);

  assert.equal(exitCode, 1);
  assert.match(state.errorOutput, /at least 12 characters/);
  assert.equal(state.connections, 0);
  assert.equal(state.createdUser, null);
  assert.equal(state.closures, 1);
});

test("missing required fields are rejected without creating an account", async () => {
  for (const field of ["name", "email", "password"]) {
    const { state, dependencies } = createHarness({
      ...validCredentials(),
      [field]: "",
    });

    const exitCode = await main(dependencies);

    assert.equal(exitCode, 1);
    assert.match(state.errorOutput, /required/);
    assert.equal(state.connections, 0);
    assert.equal(state.createdUser, null);
    assert.equal(state.closures, 1);
  }
});

test("database errors return a safe failure without sensitive details and close the connection", async () => {
  const sensitiveError = "database-user:database-password@internal-host";
  const { state, dependencies } = createHarness(validCredentials(), {
    connect: async () => {
      throw new Error(sensitiveError);
    },
  });

  const exitCode = await main(dependencies);

  assert.equal(exitCode, 1);
  assert.match(state.errorOutput, /Admin creation failed/);
  assert.equal(state.errorOutput.includes(sensitiveError), false);
  assert.equal(state.errorOutput.includes(TEST_PASSWORD), false);
  assert.equal(state.errorOutput.includes(TEST_HASH), false);
  assert.equal(state.createdUser, null);
  assert.equal(state.closures, 1);
});

test("interactive password input is not echoed", async () => {
  const input = new PassThrough();
  let output = "";
  const promptPromise = promptForAdminDetails({
    input,
    output: {
      write(chunk) {
        output += chunk;
      },
    },
  });

  input.write("Test Admin\n");
  await new Promise((resolve) => setImmediate(resolve));
  input.write("admin@example.com\n");
  await new Promise((resolve) => setImmediate(resolve));
  input.write(`${TEST_PASSWORD}\n`);

  const credentials = await promptPromise;

  assert.deepEqual(credentials, validCredentials());
  assert.equal(output.includes(TEST_PASSWORD), false);
  assert.match(output, /Admin password:/);
});
