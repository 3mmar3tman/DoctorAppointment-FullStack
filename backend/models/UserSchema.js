const mongoose = require("mongoose");
const { ROLES, SUPPORTED_ROLES } = require("../constants/roles");
const {
  EMAIL_PATTERN,
  LIMITS,
} = require("../utils/validation");

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: LIMITS.USER_NAME_MAX,
  },

  email: {
    type: String,
    unique: true,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: LIMITS.EMAIL_MAX,
    match: [EMAIL_PATTERN, "Please provide a valid email address."],
  },

  password: {
    type: String,
    required: true,
    minlength: LIMITS.PASSWORD_MIN,
    maxlength: LIMITS.PASSWORD_MAX_BYTES,
  },

  role: {
    type: String,
    enum: SUPPORTED_ROLES,
    default: ROLES.USER,
  },
});
module.exports = mongoose.model("User", UserSchema);
