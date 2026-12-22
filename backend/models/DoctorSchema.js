const mongoose = require("mongoose");
const { LIMITS } = require("../utils/validation");

const DoctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: LIMITS.DOCTOR_NAME_MAX,
  },
  specialty: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: LIMITS.DOCTOR_SPECIALTY_MAX,
  },
  image: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: LIMITS.DOCTOR_DESCRIPTION_MAX,
  },
  experienceYears: {
    type: Number,
    required: true,
    min: 0,
    max: LIMITS.DOCTOR_EXPERIENCE_MAX,
    validate: {
      validator: Number.isInteger,
      message: "Experience years must be an integer.",
    },
  },
});

module.exports = mongoose.model("Doctor", DoctorSchema);
