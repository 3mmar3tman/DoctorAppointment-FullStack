const mongoose = require("mongoose");
const { LIMITS, normalizeDepartmentName } = require("../utils/validation");

const departmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    set: normalizeDepartmentName,
    minlength: 1,
    maxlength: LIMITS.DEPARTMENT_NAME_MAX,
  },
  description: {
    type: String,
    trim: true,
    maxlength: LIMITS.DEPARTMENT_DESCRIPTION_MAX,
  },
  image: {
    type: String,
    trim: true,
    maxlength: 255,
  },
});

departmentSchema.index(
  { name: 1 },
  {
    unique: true,
    collation: { locale: "en", strength: 2 },
  }
);

module.exports = mongoose.model("Department", departmentSchema);
