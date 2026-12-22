import {
  APPOINTMENT_STATUSES,
  canCancelAppointment,
  getAppointmentStatusLabel,
  getAppointmentTransitionConfirmationLabel,
  getAppointmentTransitionLabel,
  getAllowedAppointmentTransitions,
  normalizeAppointmentStatus,
} from "./appointmentStatus";

test("normalizes legacy and invalid appointment statuses to pending", () => {
  expect(APPOINTMENT_STATUSES).toEqual([
    "pending",
    "confirmed",
    "completed",
    "cancelled",
  ]);
  expect(normalizeAppointmentStatus(undefined)).toBe("pending");
  expect(normalizeAppointmentStatus(null)).toBe("pending");
  expect(normalizeAppointmentStatus("")).toBe("pending");
  expect(normalizeAppointmentStatus("archived")).toBe("pending");
  expect(normalizeAppointmentStatus("confirmed")).toBe("confirmed");
  expect(getAppointmentStatusLabel(undefined)).toBe("Pending");
  expect(getAppointmentStatusLabel("completed")).toBe("Completed");
});

test("allows cancellation only for pending or confirmed appointments", () => {
  expect(canCancelAppointment("pending")).toBe(true);
  expect(canCancelAppointment("confirmed")).toBe(true);
  expect(canCancelAppointment("completed")).toBe(false);
  expect(canCancelAppointment("cancelled")).toBe(false);
  expect(canCancelAppointment({ status: "pending" })).toBe(true);
  expect(canCancelAppointment({ status: "cancelled" })).toBe(false);
  expect(canCancelAppointment({})).toBe(true);
});

test("exposes only valid lifecycle transitions and labels", () => {
  expect(getAllowedAppointmentTransitions("pending")).toEqual([
    "confirmed",
    "cancelled",
  ]);
  expect(getAllowedAppointmentTransitions("confirmed")).toEqual([
    "completed",
    "cancelled",
  ]);
  expect(getAllowedAppointmentTransitions("completed")).toEqual([]);
  expect(getAllowedAppointmentTransitions("cancelled")).toEqual([]);
  expect(getAllowedAppointmentTransitions(undefined)).toEqual([
    "confirmed",
    "cancelled",
  ]);

  const pendingTransitions = getAllowedAppointmentTransitions("pending");
  pendingTransitions.push("completed");
  expect(getAllowedAppointmentTransitions("pending")).toEqual([
    "confirmed",
    "cancelled",
  ]);

  expect(getAppointmentTransitionLabel("confirmed")).toBe("Confirm appointment");
  expect(getAppointmentTransitionLabel("completed")).toBe("Mark as completed");
  expect(getAppointmentTransitionLabel("cancelled")).toBe("Cancel appointment");
  expect(getAppointmentTransitionLabel("unknown")).toBe("Update status");
  expect(getAppointmentTransitionConfirmationLabel("confirmed")).toBe(
    "Yes, confirm appointment"
  );
  expect(getAppointmentTransitionConfirmationLabel("completed")).toBe(
    "Yes, mark as completed"
  );
  expect(getAppointmentTransitionConfirmationLabel("cancelled")).toBe(
    "Yes, cancel appointment"
  );
});
