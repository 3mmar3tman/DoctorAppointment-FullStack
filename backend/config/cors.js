const LOCAL_ORIGINS = Object.freeze([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

const normalizeOrigin = (value) => {
  const parsed = new URL(value);
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error("CORS_ORIGINS must contain only exact HTTP(S) origins.");
  }

  return parsed.origin;
};

const parseAllowedOrigins = (value = "") => {
  const configuredOrigins = value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map(normalizeOrigin);

  return new Set([...LOCAL_ORIGINS, ...configuredOrigins]);
};

const createCorsOptions = (configuredOrigins = process.env.CORS_ORIGINS || "") => {
  const allowedOrigins = parseAllowedOrigins(configuredOrigins);

  return {
    credentials: false,
    methods: ["GET", "HEAD", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      const error = new Error("CORS origin rejected");
      error.statusCode = 403;
      error.publicMessage = "Origin not allowed by CORS.";
      return callback(error);
    },
  };
};

module.exports = {
  LOCAL_ORIGINS,
  parseAllowedOrigins,
  createCorsOptions,
};
