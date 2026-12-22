import { apiUrl } from "../config/api";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const responseMessage = (data, fallback) =>
  data?.message || data?.msg || data?.error || fallback;

export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    authenticated = false,
    headers = {},
    signal,
  } = {}
) {
  const requestHeaders = { ...headers };
  let requestBody = body;

  if (authenticated) {
    const token = localStorage.getItem("token");
    if (!token) {
      throw new ApiError("Please sign in to continue.", 401);
    }
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  if (body && !(body instanceof FormData)) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "We could not connect to the service. Check your connection and try again."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  let data = null;
  try {
    data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
  } catch {
    if (response.ok) {
      throw new ApiError("The service returned an unreadable response.");
    }
  }

  if (!response.ok) {
    if (authenticated && response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    throw new ApiError(
      responseMessage(data, "The request could not be completed. Please try again."),
      response.status
    );
  }

  return data;
}
