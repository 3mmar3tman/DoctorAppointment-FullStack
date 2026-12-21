const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");
const { app, validateEnvironment } = require("../server");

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

const request = (path) =>
  new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}${path}`, { agent: false }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => resolve({ status: res.statusCode, body }));
    });

    req.on("error", reject);
  });

test("GET / returns the server status message", async () => {
  const response = await request("/");

  assert.equal(response.status, 200);
  assert.equal(response.body, "Server is running successfully");
});

test("unknown routes return the existing JSON 404 response", async () => {
  const response = await request("/route-that-does-not-exist");

  assert.equal(response.status, 404);
  assert.deepEqual(JSON.parse(response.body), { message: "Route not found" });
});

test("environment validation supplies the aligned default port", () => {
  const result = validateEnvironment({
    MONGO_URI: "test-database-uri",
    SECRET_KEY: "test-secret",
  });

  assert.deepEqual(result, { port: 5000 });
});

test("environment validation reports missing variables without exposing values", () => {
  assert.throws(
    () => validateEnvironment({ PORT: "5000" }),
    /Missing required environment variables: MONGO_URI, SECRET_KEY/
  );
});

test("environment validation rejects invalid ports", () => {
  assert.throws(
    () =>
      validateEnvironment({
        MONGO_URI: "test-database-uri",
        SECRET_KEY: "test-secret",
        PORT: "not-a-port",
      }),
    /PORT must be an integer between 1 and 65535/
  );
});
