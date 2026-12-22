const APPOINTMENT_STATUS = Object.freeze({
  PENDING: "pending",
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
});

const APPOINTMENT_STATUSES = Object.freeze(Object.values(APPOINTMENT_STATUS));

// Allowed lifecycle transitions. Completed and cancelled are terminal states.
const APPOINTMENT_TRANSITIONS = Object.freeze({
  [APPOINTMENT_STATUS.PENDING]: Object.freeze([
    APPOINTMENT_STATUS.CONFIRMED,
    APPOINTMENT_STATUS.CANCELLED,
  ]),
  [APPOINTMENT_STATUS.CONFIRMED]: Object.freeze([
    APPOINTMENT_STATUS.COMPLETED,
    APPOINTMENT_STATUS.CANCELLED,
  ]),
  [APPOINTMENT_STATUS.COMPLETED]: Object.freeze([]),
  [APPOINTMENT_STATUS.CANCELLED]: Object.freeze([]),
});

const isAppointmentStatus = (value) =>
  typeof value === "string" && APPOINTMENT_STATUSES.includes(value);

// Legacy records without a stored status behave as pending without a migration.
const getEffectiveAppointmentStatus = (status) =>
  status === undefined || status === null || status === ""
    ? APPOINTMENT_STATUS.PENDING
    : status;

const getAllowedAppointmentTransitions = (status) =>
  APPOINTMENT_TRANSITIONS[getEffectiveAppointmentStatus(status)] || [];

const canTransitionAppointmentStatus = (fromStatus, toStatus) =>
  isAppointmentStatus(toStatus) &&
  getAllowedAppointmentTransitions(fromStatus).includes(toStatus);

module.exports = {
  APPOINTMENT_STATUS,
  APPOINTMENT_STATUSES,
  APPOINTMENT_TRANSITIONS,
  isAppointmentStatus,
  getEffectiveAppointmentStatus,
  getAllowedAppointmentTransitions,
  canTransitionAppointmentStatus,
};
