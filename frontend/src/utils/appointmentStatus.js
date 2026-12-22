export const APPOINTMENT_STATUSES = ["pending", "confirmed", "completed", "cancelled"];

export const APPOINTMENT_STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const APPOINTMENT_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export const normalizeAppointmentStatus = (status) =>
  APPOINTMENT_STATUSES.includes(status) ? status : "pending";

export const getAppointmentStatusLabel = (status) =>
  APPOINTMENT_STATUS_LABELS[normalizeAppointmentStatus(status)];

export const canCancelAppointment = (appointmentOrStatus) => {
  const status =
    typeof appointmentOrStatus === "string"
      ? appointmentOrStatus
      : appointmentOrStatus?.status;
  const normalized = normalizeAppointmentStatus(status);
  return normalized === "pending" || normalized === "confirmed";
};

export const getAllowedAppointmentTransitions = (status) => [
  ...(APPOINTMENT_TRANSITIONS[normalizeAppointmentStatus(status)] || []),
];

export const getAppointmentTransitionLabel = (status) => {
  switch (status) {
    case "confirmed":
      return "Confirm appointment";
    case "completed":
      return "Mark as completed";
    case "cancelled":
      return "Cancel appointment";
    default:
      return "Update status";
  }
};

export const getAppointmentTransitionConfirmationLabel = (status) => {
  switch (status) {
    case "confirmed":
      return "Yes, confirm appointment";
    case "completed":
      return "Yes, mark as completed";
    case "cancelled":
      return "Yes, cancel appointment";
    default:
      return "Yes, update status";
  }
};
