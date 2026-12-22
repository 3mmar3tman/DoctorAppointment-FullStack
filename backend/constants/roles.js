const ROLES = Object.freeze({
  USER: "user",
  ADMIN: "admin",
});

const SUPPORTED_ROLES = Object.freeze(Object.values(ROLES));

module.exports = { ROLES, SUPPORTED_ROLES };
