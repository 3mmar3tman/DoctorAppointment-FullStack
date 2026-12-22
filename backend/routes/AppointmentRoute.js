const express = require("express");
const router = express.Router();
const Appointment = require("../models/AppointmentSchema");
const Doctor = require("../models/DoctorSchema");
const User = require("../models/UserSchema");
const auth = require("../auth/Middleware");
const { ROLES } = require("../constants/roles");
const {
  APPOINTMENT_STATUS,
  canTransitionAppointmentStatus,
  getEffectiveAppointmentStatus,
} = require("../constants/appointmentStatus");
const {
  LIMITS,
  HttpError,
  escapeRegExp,
  getCalendarDateKey,
  getCalendarDayBounds,
  isDateOnOrAfterToday,
  isObjectIdString,
  parseDate,
  parsePagination,
  requireObjectBody,
  validateAppointmentStatus,
  validateObjectId,
  validateString,
} = require("../utils/validation");

const serializeAppointment = (appointment) => {
  if (!appointment) return appointment;
  const source =
    typeof appointment.toJSON === "function"
      ? appointment.toJSON()
      : appointment;

  return {
    ...source,
    status: getEffectiveAppointmentStatus(source.status),
  };
};

// Matches pending status plus legacy appointments that have no stored status.
const buildEffectiveStatusMatch = (status) => {
  if (status === APPOINTMENT_STATUS.PENDING) {
    return {
      $or: [
        { status: APPOINTMENT_STATUS.PENDING },
        { status: { $in: [null, ""] } },
      ],
    };
  }

  return { status };
};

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
    status: APPOINTMENT_STATUS.PENDING,
  });

  res.status(201).json(serializeAppointment(appointment));
});

router.get("/getAppointments", auth(), async (req, res) => {
  const appointments = await Appointment.find({ user: req.user.id }).populate(
    "doctor"
  );
  res.json(appointments.map(serializeAppointment));
});

router.delete(
  "/cancelAppointment/:id",
  auth(ROLES.USER),
  async (req, res) => {
    const appointmentId = validateObjectId(req.params.id, "Appointment ID");

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      user: req.user.id,
    });

    if (!appointment) {
      return res
        .status(404)
        .json({ message: "Appointment not found or not authorized" });
    }

    const currentStatus = getEffectiveAppointmentStatus(appointment.status);
    if (
      !canTransitionAppointmentStatus(
        currentStatus,
        APPOINTMENT_STATUS.CANCELLED
      )
    ) {
      return res.status(409).json({
        message: "Only pending or confirmed appointments can be cancelled.",
      });
    }

    const updated = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        user: req.user.id,
        ...buildEffectiveStatusMatch(currentStatus),
      },
      { $set: { status: APPOINTMENT_STATUS.CANCELLED } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        message: "Appointment status changed. Please refresh and try again.",
      });
    }

    return res.status(200).json({
      message: "Appointment cancelled successfully",
      appointment: serializeAppointment(updated),
    });
  }
);

router.get("/admin/appointments/stats", auth(ROLES.ADMIN), async (req, res) => {
  const [total, pending, confirmed, completed, cancelled] = await Promise.all([
    Appointment.countDocuments({}),
    Appointment.countDocuments(
      buildEffectiveStatusMatch(APPOINTMENT_STATUS.PENDING)
    ),
    Appointment.countDocuments({ status: APPOINTMENT_STATUS.CONFIRMED }),
    Appointment.countDocuments({ status: APPOINTMENT_STATUS.COMPLETED }),
    Appointment.countDocuments({ status: APPOINTMENT_STATUS.CANCELLED }),
  ]);

  res.status(200).json({ total, pending, confirmed, completed, cancelled });
});

router.get("/admin/appointments", auth(ROLES.ADMIN), async (req, res) => {
  const query = req.query || {};
  if (
    Object.keys(query).some(
      (key) => key.includes("$") || key.includes("[") || key.includes("]")
    )
  ) {
    throw new HttpError(400, "Invalid query parameters.");
  }
  const conditions = [];

  if (
    query.status !== undefined &&
    query.status !== "" &&
    query.status !== "all"
  ) {
    const status = validateAppointmentStatus(query.status, "Status");
    conditions.push(buildEffectiveStatusMatch(status));
  }

  if (query.doctor !== undefined && query.doctor !== "") {
    const doctorId = validateObjectId(query.doctor, "Doctor ID");
    conditions.push({ doctor: doctorId });
  }

  if (query.date !== undefined && query.date !== "") {
    const parsedDate = parseDate(query.date, "Date");
    const calendarDate = getCalendarDateKey(parsedDate);
    const bounds = getCalendarDayBounds(calendarDate);
    if (!bounds) {
      throw new HttpError(400, "Date must be a valid calendar date.");
    }
    conditions.push({ date: { $gte: bounds.start, $lt: bounds.end } });
  }

  const { page, limit, skip } = parsePagination(query);

  if (query.search !== undefined && query.search !== "") {
    const search = validateString(query.search, "Search", {
      maxLength: LIMITS.APPOINTMENT_SEARCH_MAX,
    });
    const pattern = new RegExp(escapeRegExp(search), "i");
    const [userIds, doctorIds] = await Promise.all([
      User.distinct("_id", {
        $or: [{ name: pattern }, { email: pattern }],
      }),
      Doctor.distinct("_id", {
        $or: [{ name: pattern }, { specialty: pattern }],
      }),
    ]);

    const searchConditions = [{ reason: pattern }];
    if (userIds.length > 0) {
      searchConditions.push({ user: { $in: userIds } });
    }
    if (doctorIds.length > 0) {
      searchConditions.push({ doctor: { $in: doctorIds } });
    }
    if (isObjectIdString(search)) {
      searchConditions.push({ _id: search });
    }
    conditions.push({ $or: searchConditions });
  }

  const filter =
    conditions.length === 0
      ? {}
      : conditions.length === 1
      ? conditions[0]
      : { $and: conditions };

  const total = await Appointment.countDocuments(filter);
  const appointments = await Appointment.find(filter)
    .sort({ date: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .populate("doctor")
    .populate("user", "name email");

  res.status(200).json({
    appointments: appointments.map(serializeAppointment),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

router.patch(
  "/admin/appointments/:id/status",
  auth(ROLES.ADMIN),
  async (req, res) => {
    const appointmentId = validateObjectId(req.params.id, "Appointment ID");
    const body = requireObjectBody(req.body);
    const nextStatus = validateAppointmentStatus(body.status, "Status");

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const currentStatus = getEffectiveAppointmentStatus(appointment.status);
    if (!canTransitionAppointmentStatus(currentStatus, nextStatus)) {
      return res.status(409).json({
        message: `Invalid status transition from ${currentStatus} to ${nextStatus}.`,
      });
    }

    const updated = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        ...buildEffectiveStatusMatch(currentStatus),
      },
      { $set: { status: nextStatus } },
      { new: true }
    )
      .populate("doctor")
      .populate("user", "name email");

    if (!updated) {
      return res.status(409).json({
        message: "Appointment status changed. Please refresh and try again.",
      });
    }

    return res.status(200).json({
      message: "Appointment status updated successfully",
      appointment: serializeAppointment(updated),
    });
  }
);

module.exports = router;
