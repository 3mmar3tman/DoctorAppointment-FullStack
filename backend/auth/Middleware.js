const { verifyToken } = require("../utils/jwt");

const auth = (requiredRole = null) => {
  return (req, res, next) => {
    const authorization = req.headers["authorization"];
    const match =
      typeof authorization === "string"
        ? authorization.match(/^Bearer\s+(\S+)$/i)
        : null;

    if (!match) {
      return res.status(401).json({ message: "Authentication required." });
    }

    let decoded;
    try {
      decoded = verifyToken(match[1]);
    } catch {
      return res.status(401).json({ message: "Authentication required." });
    }

    req.user = decoded;

    if (requiredRole && decoded.role !== requiredRole) {
      return res.status(403).json({
        message: "Access denied. Insufficient permissions.",
      });
    }

    return next();
  };
};
module.exports = auth;
