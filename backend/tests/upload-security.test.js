const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const http = require("node:http");
const { after, afterEach, before, test } = require("node:test");

const TEST_UPLOAD_DIRECTORY = path.join(
  os.tmpdir(),
  "opencode",
  `doctor-upload-tests-${process.pid}-${Date.now()}`
);
process.env.UPLOAD_DIR = TEST_UPLOAD_DIRECTORY;
process.env.SECRET_KEY = "upload-security-test-secret";

const { ROLES } = require("../constants/roles");
const { signToken } = require("../utils/jwt");
const Doctor = require("../models/DoctorSchema");
const {
  MAX_FILE_SIZE,
  UPLOAD_DIRECTORY,
  validateImageFile,
  storeDoctorImage,
} = require("../config/upload");
const { app } = require("../server");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
  "base64"
);
const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00,
  0x01,
]);
const WEBP = Buffer.concat([
  Buffer.from("RIFF"),
  Buffer.from([0x10, 0x00, 0x00, 0x00]),
  Buffer.from("WEBP"),
  Buffer.from("VP8 "),
]);
const adminToken = signToken({
  email: "admin@example.com",
  id: "507f1f77bcf86cd799439011",
  role: ROLES.ADMIN,
});
const userToken = signToken({
  email: "user@example.com",
  id: "507f1f77bcf86cd799439012",
  role: ROLES.USER,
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
  const boundary = `----DoctorUploadTest${Date.now()}${Math.random()}`;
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
        `--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldName || "image"}"; filename="${file.filename || "doctor.png"}"\r\nContent-Type: ${file.contentType}\r\n\r\n`
      ),
      file.content,
      Buffer.from("\r\n")
    );
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));

  return { boundary, body: Buffer.concat(chunks) };
};

const postMultipart = ({ token, fields, file }) => {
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
          resolve({ status: res.statusCode, body: JSON.parse(responseBody) })
        );
      }
    );
    req.on("error", reject);
    req.end(body);
  });
};

const getFile = (filename) =>
  new Promise((resolve, reject) => {
    const req = http.get(
      `${baseUrl}/uploads/${filename}`,
      { agent: false },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () =>
          resolve({ status: res.statusCode, body: Buffer.concat(chunks) })
        );
      }
    );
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

const validFile = (overrides = {}) => ({
  filename: "doctor.png",
  contentType: "image/png",
  content: PNG,
  ...overrides,
});

test("unauthenticated and non-admin uploads are rejected before files are stored", async (t) => {
  const save = t.mock.method(Doctor.prototype, "save", async function () {
    return this;
  });

  const unauthenticated = await postMultipart({
    file: validFile({ contentType: "image/gif" }),
  });
  assert.equal(unauthenticated.status, 401);

  const nonAdmin = await postMultipart({
    token: userToken,
    file: validFile({ content: Buffer.alloc(MAX_FILE_SIZE + 1, 1) }),
  });
  assert.equal(nonAdmin.status, 403);
  assert.deepEqual(await uploadedFiles(), []);
  assert.equal(save.mock.callCount(), 0);
});

test("an admin upload succeeds with a safe generated filename and remains publicly readable", async (t) => {
  t.mock.method(Doctor.prototype, "save", async function () {
    return this;
  });

  const response = await postMultipart({
    token: adminToken,
    file: validFile({ filename: "../../unsafe-name.exe" }),
  });

  assert.equal(response.status, 201);
  assert.match(
    response.body.image,
    /^doctor-\d+-[a-f0-9]{32}\.png$/
  );
  const files = await uploadedFiles();
  assert.deepEqual(files, [response.body.image]);
  assert.deepEqual(
    await fs.promises.readFile(path.join(UPLOAD_DIRECTORY, files[0])),
    PNG
  );

  const publicImage = await getFile(response.body.image);
  assert.equal(publicImage.status, 200);
  assert.deepEqual(publicImage.body, PNG);
});

test("JPEG and WebP content signatures are accepted", async () => {
  for (const [mimetype, content] of [
    ["image/jpeg", JPEG],
    ["image/webp", WEBP],
  ]) {
    const detected = await validateImageFile({
      mimetype,
      buffer: content,
    });
    assert.equal(detected.mime, mimetype);
  }
});

test("a generated filename collision preserves the pre-existing image", async (t) => {
  const timestamp = 1700000000000;
  const randomBytes = Buffer.alloc(16, 1);
  const filename = `doctor-${timestamp}-${randomBytes.toString("hex")}.png`;
  const existingContents = Buffer.from("existing-image");
  await fs.promises.mkdir(UPLOAD_DIRECTORY, { recursive: true });
  await fs.promises.writeFile(
    path.join(UPLOAD_DIRECTORY, filename),
    existingContents
  );
  t.mock.method(Date, "now", () => timestamp);
  t.mock.method(crypto, "randomBytes", () => randomBytes);

  await assert.rejects(
    storeDoctorImage({ mimetype: "image/png", buffer: PNG }),
    (error) => error.code === "EEXIST"
  );
  assert.deepEqual(
    await fs.promises.readFile(path.join(UPLOAD_DIRECTORY, filename)),
    existingContents
  );
});

test("an unsupported MIME type is rejected without storing a file", async () => {
  const response = await postMultipart({
    token: adminToken,
    file: validFile({ contentType: "image/gif" }),
  });

  assert.equal(response.status, 415);
  assert.deepEqual(response.body, {
    message: "Only JPEG, PNG, and WebP images are allowed.",
  });
  assert.deepEqual(await uploadedFiles(), []);
});

test("a spoofed MIME type and content mismatch is rejected", async () => {
  const response = await postMultipart({
    token: adminToken,
    file: validFile({ filename: "fake.jpg", contentType: "image/jpeg" }),
  });

  assert.equal(response.status, 415);
  assert.deepEqual(response.body, {
    message: "Only JPEG, PNG, and WebP images are allowed.",
  });
  assert.deepEqual(await uploadedFiles(), []);
});

test("a file exceeding 2 MB returns a safe 413 response", async () => {
  const response = await postMultipart({
    token: adminToken,
    file: validFile({ content: Buffer.alloc(MAX_FILE_SIZE + 1, 1) }),
  });

  assert.equal(response.status, 413);
  assert.deepEqual(response.body, {
    message: "Image size exceeds the 2 MB limit.",
  });
  assert.deepEqual(await uploadedFiles(), []);
});

test("required doctor fields are checked before permanent storage", async () => {
  const { description, ...fieldsWithoutDescription } = validFields;
  const response = await postMultipart({
    token: adminToken,
    fields: fieldsWithoutDescription,
    file: validFile(),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Description is required." });
  assert.deepEqual(await uploadedFiles(), []);
});

test("doctor validation failure removes the newly stored image", async (t) => {
  t.mock.method(Doctor.prototype, "save", async function () {
    const error = new Error("Sensitive validation details");
    error.name = "ValidationError";
    throw error;
  });

  const response = await postMultipart({ token: adminToken, file: validFile() });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Invalid request data." });
  assert.deepEqual(await uploadedFiles(), []);
});

test("database persistence failure removes the image without exposing internals", async (t) => {
  t.mock.method(Doctor.prototype, "save", async function () {
    throw new Error("Sensitive database details");
  });
  const log = t.mock.method(console, "error", () => {});

  const response = await postMultipart({ token: adminToken, file: validFile() });

  assert.equal(response.status, 500);
  assert.deepEqual(response.body, { message: "Internal Server Error" });
  assert.deepEqual(await uploadedFiles(), []);
  assert.equal(log.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0], "Internal server error");
});

test("Multer field errors return a safe 400 response", async () => {
  const response = await postMultipart({
    token: adminToken,
    file: validFile({ fieldName: "unexpected" }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { message: "Invalid file upload." });
  assert.deepEqual(await uploadedFiles(), []);
});
