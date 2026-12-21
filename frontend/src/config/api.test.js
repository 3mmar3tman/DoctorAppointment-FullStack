import {
  API_BASE_URL,
  apiUrl,
  normalizeApiBaseUrl,
} from "./api";

test("normalizes the configured API base URL", () => {
  expect(normalizeApiBaseUrl("https://api.example.com/")).toBe(
    "https://api.example.com"
  );
});

test("uses the local backend as the development fallback", () => {
  expect(normalizeApiBaseUrl()).toBe("http://localhost:5000");
});

test("builds endpoint URLs without duplicate slashes", () => {
  expect(apiUrl("/doctor/allDoctors")).toBe(
    `${API_BASE_URL}/doctor/allDoctors`
  );
});

test("rejects invalid or non-HTTP API URLs", () => {
  expect(() => normalizeApiBaseUrl("not-a-url")).toThrow(
    "REACT_APP_API_URL must be a valid absolute HTTP(S) URL."
  );
  expect(() => normalizeApiBaseUrl("file:///tmp/api")).toThrow(
    "REACT_APP_API_URL must be a valid absolute HTTP(S) URL."
  );
});
