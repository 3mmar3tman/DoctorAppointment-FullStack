const express = require("express");
const router = express.Router();
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const auth = require("../auth/Middleware");
const {
  LIMITS,
  HttpError,
  isDateOnOrAfterToday,
  parseDate,
  requireObjectBody,
  validateObjectId,
  validateString,
} = require("../utils/validation");

router.post("/bookAppointment", auth(), async (req, res) => {
  const body = requireObjectBody(req.body);
  const doctorId = validateObjectId(body.doctor, "Doctor ID");
  const appointmentDate = parseDate(body.date, "Appointment date");
  // Compare the appointment's business-timezone calendar date with today's date.
  if (!isDateOnOrAfterToday(appointmentDate)) {
    throw new HttpError(400, "Appointment date cannot be in the past.");
  }
  const reason = validateString(body.reason, "Reason", {
    maxLength: LIMITS.APPOINTMENT_REASON_MAX,
  });

  const doctorExists = await Doctor.exists({ _id: doctorId });
  if (!doctorExists) {
    throw new HttpError(404, "Doctor not found");
  }

  const appointment = await Appointment.create({
    user: req.user.id,
    doctor: doctorId,
    date: appointmentDate,
    reason,
  });

  res.status(201).json(appointment);
});

router.get("/getAppointments", auth(), async (req, res) => {
  const appointments = await Appointment.find({ user: req.user.id }).populate(
    "doctor"
  );
  res.json(appointments);
});

router.delete("/cancelAppointment/:id", auth(), async (req, res) => {
  const appointmentId = validateObjectId(req.params.id, "Appointment ID");

  const appointment = await Appointment.findOneAndDelete({
    _id: appointmentId,
    user: req.user.id,
  });

  if (!appointment) {
    return res
      .status(404)
      .json({ message: "Appointment not found or not authorized" });
  }

  res.status(200).json({ message: "Appointment deleted successfully" });
});

module.exports = router;
