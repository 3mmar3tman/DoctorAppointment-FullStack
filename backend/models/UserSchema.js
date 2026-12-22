const mongoose = require("mongoose");
const { ROLES, SUPPORTED_ROLES } = require("../constants/roles");

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },

  email: {
    type: String,
    uniqe: true,
    required: true,
  },

  password: {
    type: String,
    required: true,
  },

  role: {
    type: String,
    enum: SUPPORTED_ROLES,
    default: ROLES.USER,
  },
});
module.exports = mongoose.model("User", UserSchema);
