const mongoose = require("mongoose");
const { LIMITS } = require("../utils/validation");

const AppointmentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Doctor",
    required: true,
  },

  date: {
    type: Date,
    required: true,
  },

  reason: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: LIMITS.APPOINTMENT_REASON_MAX,
  },
});

module.exports = mongoose.model("Appointment", AppointmentSchema);
