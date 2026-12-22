const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const http = require("node:http");
const { after, afterEach, before, test } = require("node:test");

const TEST_UPLOAD_DIRECTORY = path.join(
  os.tmpdir(),
  "opencode",
  `doctor-validation-tests-${process.pid}-${Date.now()}`
);
process.env.UPLOAD_DIR = TEST_UPLOAD_DIRECTORY;
process.env.SECRET_KEY = "doctor-validation-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Doctor = require("../models/DoctorSchema");
const { UPLOAD_DIRECTORY } = require("../config/upload");
const { app } = require("../server");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
  "base64"
);
const adminToken = signToken({
  email: "admin@example.com",
  id: "507f1f77bcf86cd799439011",
  role: ROLES.ADMIN,
});
const validFields = {
  name: "Test Doctor",
  specialty: "Cardiology",
  description: "Heart specialist",
  experienceYears: "10",
};

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  await fs.promises.rm(TEST_UPLOAD_DIRECTORY, { recursive: true, force: true });
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await fs.promises.rm(TEST_UPLOAD_DIRECTORY, { recursive: true, force: true });
});

const multipartBody = ({ fields = validFields, file } = {}) => {
  const boundary = `----DoctorValidationTest${Date.now()}${Math.random()}`;
  const chunks = [];

  for (const [name, value] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
      )
    );
  }

  if (file) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="doctor.png"\r\nContent-Type: image/png\r\n\r\n`
      ),
      file,
      Buffer.from("\r\n")
    );
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));

  return { boundary, body: Buffer.concat(chunks) };
};

const postMultipart = ({ token = adminToken, fields, file } = {}) => {
  const { boundary, body } = multipartBody({ fields, file });
  const headers = {
    "Content-Type": `multipart/form-data; boundary=${boundary}`,
    "Content-Length": body.length,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  return new Promise((resolve, reject) => {
    const req = http.request(
      `${baseUrl}/doctor/addDoctors`,
      { method: "POST", headers, agent: false },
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
};

const getJson = (path) =>
  new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}${path}`, { agent: false }, (res) => {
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
    });
    req.on("error", reject);
  });

const uploadedFiles = async () => {
  try {
    return await fs.promises.readdir(UPLOAD_DIRECTORY);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
};

test("doctor creation rejects invalid multipart fields before storing images", async (t) => {
  const save = t.mock.method(Doctor.prototype, "save", async function () {
    return this;
  });

  const cases = [
    [{ ...validFields, name: "   " }, /Name is required/],
    [{ ...validFields, specialty: "" }, /Specialty is required/],
    [{ ...validFields, description: "   " }, /Description is required/],
    [{ ...validFields, experienceYears: "-1" }, /between 0 and 80/],
    [{ ...validFields, experienceYears: "1.5" }, /must be an integer/],
    [{ ...validFields, experienceYears: "81" }, /between 0 and 80/],
    [{ ...validFields, name: "a".repeat(101) }, /at most 100 characters/],
    [
      { ...validFields, description: "a".repeat(5001) },
      /at most 5000 characters/,
    ],
  ];

  for (const [fields, messagePattern] of cases) {
    const response = await postMultipart({ fields, file: PNG });

    assert.equal(response.status, 400);
    assert.match(response.body.message, messagePattern);
    assert.deepEqual(await uploadedFiles(), []);
  }

  assert.equal(save.mock.callCount(), 0);
});

test("doctor creation requires an image after validating text fields", async (t) => {
  const save = t.mock.method(Doctor.prototype, "save", async function () {
    return this;
  });

  const response = await postMultipart({ fields: validFields });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    message: "A doctor profile image is required.",
  });
  assert.deepEqual(await uploadedFiles(), []);
  assert.equal(save.mock.callCount(), 0);
});

test("doctor creation accepts experience boundaries and stores numeric values", async (t) => {
  const savedDoctors = [];
  t.mock.method(Doctor.prototype, "save", async function () {
    savedDoctors.push(this);
    return this;
  });

  for (const experienceYears of ["0", "80"]) {
    const response = await postMultipart({
      fields: {
        ...validFields,
        name: "  Boundary Doctor  ",
        experienceYears,
      },
      file: PNG,
    });

    assert.equal(response.status, 201);
    const savedDoctor = savedDoctors[savedDoctors.length - 1];
    assert.equal(savedDoctor.name, "Boundary Doctor");
    assert.equal(savedDoctor.experienceYears, Number(experienceYears));
    assert.equal(typeof savedDoctor.experienceYears, "number");
  }

  assert.equal(savedDoctors.length, 2);
});

test("doctor lookup rejects invalid IDs and preserves safe 404 responses", async (t) => {
  let lookupCount = 0;
  t.mock.method(Doctor, "findById", async () => {
    lookupCount += 1;
    return null;
  });

  const invalid = await getJson("/doctor/getDoctor/not-an-object-id");
  assert.equal(invalid.status, 400);
  assert.deepEqual(invalid.body, { message: "Doctor ID is invalid." });
  assert.equal(lookupCount, 0);

  const missing = await getJson(
    "/doctor/getDoctor/507f1f77bcf86cd799439011"
  );
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.body, { message: "Doctor not found" });
  assert.equal(lookupCount, 1);
});

test("doctor lookup database failures use the safe centralized 500 response", async (t) => {
  t.mock.method(Doctor, "findById", async () => {
    throw new Error("sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await getJson(
    "/doctor/getDoctor/507f1f77bcf86cd799439011"
  );

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.equal(JSON.stringify(response.body).includes("database"), false);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});

test("specialty filtering escapes regex input and validates its length", async (t) => {
  let filter;
  t.mock.method(Doctor, "find", async (query) => {
    filter = query;
    return [];
  });

  const literal = await getJson(
    `/doctor/doctor/bySpecialty/${encodeURIComponent("Cardio.*(Heart)+")}`
  );
  assert.equal(literal.status, 200);
  assert.equal(filter.specialty.$regex.test("Cardio.*(Heart)+"), true);
  assert.equal(filter.specialty.$regex.test("Cardiology"), false);

  const parenthesis = await getJson(
    `/doctor/doctor/bySpecialty/${encodeURIComponent("(")}`
  );
  assert.equal(parenthesis.status, 200);

  const oversized = await getJson(
    `/doctor/doctor/bySpecialty/${"a".repeat(101)}`
  );
  assert.equal(oversized.status, 400);
  assert.match(oversized.body.message, /at most 100 characters/);
});
