const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");
process.env.TRUST_PROXY_HOPS = "0";
const { app } = require("../server");
const {
  REGISTRATION_LIMIT,
  SIGNIN_LIMIT,
} = require("../config/rateLimit");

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

const request = (path, method = "GET", payload, extraHeaders = {}) =>
  new Promise((resolve, reject) => {
    const requestBody = payload === undefined ? null : JSON.stringify(payload);
    const req = http.request(
      `${baseUrl}${path}`,
      {
        method,
        agent: false,
        headers: {
          ...(requestBody
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(requestBody),
              }
            : {}),
          ...extraHeaders,
        },
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            body:
              body && res.headers["content-type"]?.includes("application/json")
                ? JSON.parse(body)
                : body,
            headers: res.headers,
          })
        );
      }
    );
    req.on("error", reject);
    req.end(requestBody || undefined);
  });

test("registration allows requests below its limit and then returns a consistent 429", async () => {
  for (let attempt = 0; attempt < REGISTRATION_LIMIT; attempt += 1) {
    const response = await request("/user/register", "POST", {});
    assert.equal(response.status, 400);
  }

  const limited = await request("/user/register", "POST", {});
  assert.equal(limited.status, 429);
  assert.deepEqual(limited.body, {
    message: "Too many authentication attempts. Please try again later.",
  });
  assert.ok(limited.headers["retry-after"]);
});

test("signin allows requests below its limit and then returns a consistent 429", async () => {
  for (let attempt = 0; attempt < SIGNIN_LIMIT; attempt += 1) {
    const response = await request("/user/signin", "POST", {}, {
      "X-Forwarded-For": `203.0.113.${attempt + 1}`,
    });
    assert.equal(response.status, 400);
  }

  const limited = await request("/user/signin", "POST", {}, {
    "X-Forwarded-For": "203.0.113.250",
  });
  assert.equal(limited.status, 429);
  assert.deepEqual(limited.body, {
    message: "Too many authentication attempts. Please try again later.",
  });
  assert.ok(limited.headers["retry-after"]);
});

test("rate limiting does not apply to non-authentication APIs", async () => {
  for (let requestCount = 0; requestCount < SIGNIN_LIMIT + 2; requestCount += 1) {
    const response = await request("/");
    assert.equal(response.status, 200);
  }
});
