const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, test } = require("node:test");

process.env.CORS_ORIGINS = "https://frontend.example.com";

const { app, parseTrustProxyHops } = require("../server");
const { parseAllowedOrigins, createCorsOptions } = require("../config/cors");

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

const request = (path, { method = "GET", headers = {} } = {}) =>
  new Promise((resolve, reject) => {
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
          resolve({ status: res.statusCode, headers: res.headers, body })
        );
      }
    );
    req.on("error", reject);
    req.end();
  });

test("local and configured production origins are allowed", async () => {
  for (const origin of [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://frontend.example.com",
  ]) {
    const response = await request("/", { headers: { Origin: origin } });
    assert.equal(response.status, 200);
    assert.equal(response.headers["access-control-allow-origin"], origin);
    assert.equal(response.headers["access-control-allow-credentials"], undefined);
  }
});

test("an unapproved browser origin receives a safe 403", async () => {
  const response = await request("/", {
    headers: { Origin: "https://blocked.example.com" },
  });

  assert.equal(response.status, 403);
  assert.deepEqual(JSON.parse(response.body), {
    message: "Origin not allowed by CORS.",
  });
  assert.equal(response.headers["access-control-allow-origin"], undefined);
});

test("requests without an Origin header remain available", async () => {
  const response = await request("/");
  assert.equal(response.status, 200);
  assert.equal(response.body, "Server is running successfully");
});

test("allowed and blocked preflight requests are handled correctly", async () => {
  const allowed = await request("/doctor/addDoctors", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:3000",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Authorization,Content-Type",
    },
  });
  assert.equal(allowed.status, 204);
  assert.equal(
    allowed.headers["access-control-allow-origin"],
    "http://localhost:3000"
  );
  assert.match(allowed.headers["access-control-allow-methods"], /POST/);
  assert.match(allowed.headers["access-control-allow-headers"], /Authorization/);

  const blocked = await request("/doctor/addDoctors", {
    method: "OPTIONS",
    headers: {
      Origin: "https://blocked.example.com",
      "Access-Control-Request-Method": "POST",
    },
  });
  assert.equal(blocked.status, 403);
});

test("registration preflight from the local frontend is accepted", async () => {
  const response = await request("/user/register", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:3000",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });

  assert.equal(response.status, 204);
  assert.equal(
    response.headers["access-control-allow-origin"],
    "http://localhost:3000"
  );
  assert.match(response.headers["access-control-allow-methods"], /POST/);
  assert.match(
    response.headers["access-control-allow-headers"],
    /content-type/i
  );
});

test("Helmet security headers are present and uploaded images remain cross-origin readable", async () => {
  const root = await request("/");
  assert.equal(root.headers["x-content-type-options"], "nosniff");
  assert.ok(root.headers["content-security-policy"]);
  assert.equal(root.headers["x-frame-options"], "SAMEORIGIN");

  const upload = await request("/uploads/not-found.png", {
    headers: { Origin: "http://localhost:3000" },
  });
  assert.equal(upload.status, 404);
  assert.equal(upload.headers["cross-origin-resource-policy"], "cross-origin");
});

test("proxy trust is disabled by default and only accepts a bounded hop count", () => {
  assert.equal(parseTrustProxyHops(undefined), false);
  assert.equal(parseTrustProxyHops("0"), false);
  assert.equal(parseTrustProxyHops("1"), 1);
  assert.throws(() => parseTrustProxyHops("true"), /TRUST_PROXY_HOPS/);
  assert.throws(() => parseTrustProxyHops("11"), /TRUST_PROXY_HOPS/);
});

test("CORS configuration rejects origins with paths", () => {
  assert.throws(
    () => parseAllowedOrigins("https://frontend.example.com/path"),
    /CORS_ORIGINS/
  );
});

test("CORS advertises only methods used by the application", () => {
  const options = createCorsOptions("");
  assert.deepEqual(options.methods, ["GET", "HEAD", "POST", "DELETE", "OPTIONS"]);
  assert.equal(options.methods.includes("PUT"), false);
  assert.equal(options.methods.includes("PATCH"), false);
});
