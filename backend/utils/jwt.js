const jwt = require("jsonwebtoken");

const JWT_ALGORITHM = "HS256";
const TOKEN_LIFETIME_SECONDS = 3600;

const signToken = ({ email, id, role }) =>
  jwt.sign(
    { email, id, role },
    process.env.SECRET_KEY,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: TOKEN_LIFETIME_SECONDS,
    }
  );

const verifyToken = (token) =>
  jwt.verify(token, process.env.SECRET_KEY, {
    algorithms: [JWT_ALGORITHM],
  });

module.exports = {
  JWT_ALGORITHM,
  TOKEN_LIFETIME_SECONDS,
  signToken,
  verifyToken,
};
