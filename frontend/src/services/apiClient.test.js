import { apiUrl } from "../config/api";
import { apiRequest, ApiError } from "./apiClient";

const jsonResponse = (data, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  headers: { get: () => "application/json" },
  json: () => Promise.resolve(data),
});

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("reports a true network failure as a connectivity error", async () => {
  global.fetch.mockRejectedValue(new TypeError("Failed to fetch"));

  await expect(
    apiRequest("/user/register", {
      method: "POST",
      body: { name: "Test User", email: "user@example.com", password: "secret" },
    })
  ).rejects.toMatchObject({
    name: "ApiError",
    status: 0,
    message:
      "We could not connect to the service. Check your connection and try again.",
  });
});

test("preserves a server error message instead of reporting a network failure", async () => {
  global.fetch.mockResolvedValue(
    jsonResponse({ message: "Internal Server Error" }, { ok: false, status: 500 })
  );

  const request = apiRequest("/user/register", {
    method: "POST",
    body: { name: "Test User", email: "user@example.com", password: "secret" },
  });

  await expect(request).rejects.toBeInstanceOf(ApiError);
  await expect(request).rejects.toMatchObject({
    status: 500,
    message: "Internal Server Error",
  });
});

test("sends the registration payload as JSON to the expected endpoint", async () => {
  const body = {
    name: "Test User",
    email: "user@example.com",
    password: "secret",
  };
  global.fetch.mockResolvedValue(
    jsonResponse(
      { token: "signed-token", user: { role: "user" } },
      { status: 201 }
    )
  );

  await expect(
    apiRequest("/user/register", { method: "POST", body })
  ).resolves.toEqual({ token: "signed-token", user: { role: "user" } });

  expect(global.fetch).toHaveBeenCalledWith(
    apiUrl("/user/register"),
    expect.objectContaining({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
});
