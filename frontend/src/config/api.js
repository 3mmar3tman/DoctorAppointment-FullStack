const DEFAULT_API_BASE_URL = "http://localhost:5000";

export const normalizeApiBaseUrl = (value = DEFAULT_API_BASE_URL) => {
  try {
    const normalizedValue = value.trim().replace(/\/+$/, "");
    const parsedUrl = new URL(normalizedValue);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Unsupported protocol");
    }

    return normalizedValue;
  } catch {
    throw new Error(
      "REACT_APP_API_URL must be a valid absolute HTTP(S) URL."
    );
  }
};

export const API_BASE_URL = normalizeApiBaseUrl(
  process.env.REACT_APP_API_URL || DEFAULT_API_BASE_URL
);

export const apiUrl = (path = "") =>
  `${API_BASE_URL}/${String(path).replace(/^\/+/, "")}`;
