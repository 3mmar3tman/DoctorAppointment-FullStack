const { rateLimit } = require("express-rate-limit");

const REGISTRATION_LIMIT = 5;
const SIGNIN_LIMIT = 10;
const REGISTRATION_WINDOW_MS = 60 * 60 * 1000;
const SIGNIN_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MESSAGE =
  "Too many authentication attempts. Please try again later.";

const createAuthRateLimiter = ({ windowMs, limit }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    handler: (req, res) => {
      res.status(429).json({ message: RATE_LIMIT_MESSAGE });
    },
  });

const registrationLimiter = createAuthRateLimiter({
  windowMs: REGISTRATION_WINDOW_MS,
  limit: REGISTRATION_LIMIT,
});

const signinLimiter = createAuthRateLimiter({
  windowMs: SIGNIN_WINDOW_MS,
  limit: SIGNIN_LIMIT,
});

module.exports = {
  REGISTRATION_LIMIT,
  SIGNIN_LIMIT,
  createAuthRateLimiter,
  registrationLimiter,
  signinLimiter,
};
