import {
  formatAppointmentDate,
  isUpcomingAppointment,
  localDateInputValue,
  parseAppointmentDate,
  sortAppointmentsByDate,
} from "./dates";

test("parses date-only API values in local time without shifting the day", () => {
  const date = parseAppointmentDate("2027-01-15T00:00:00.000Z");
  expect(date.getFullYear()).toBe(2027);
  expect(date.getMonth()).toBe(0);
  expect(date.getDate()).toBe(15);
});

test("formats real dates and handles missing or invalid dates", () => {
  expect(formatAppointmentDate("2027-01-15", { timeZone: "UTC" })).toContain("2027");
  expect(formatAppointmentDate(null)).toBe("Date not available");
  expect(formatAppointmentDate("not-a-date")).toBe("Date not available");
});

test("classifies today as upcoming and earlier dates as past", () => {
  const now = new Date(2027, 0, 15, 12);
  expect(isUpcomingAppointment("2027-01-15", now)).toBe(true);
  expect(isUpcomingAppointment("2027-01-16", now)).toBe(true);
  expect(isUpcomingAppointment("2027-01-14", now)).toBe(false);
  expect(isUpcomingAppointment(null, now)).toBe(false);
});

test("sorts appointments without mutating the source array", () => {
  const appointments = [{ date: "2027-02-01" }, { date: "2027-01-01" }];
  const sorted = sortAppointmentsByDate(appointments);
  expect(sorted[0].date).toBe("2027-01-01");
  expect(appointments[0].date).toBe("2027-02-01");
});

test("builds a local date input value", () => {
  expect(localDateInputValue(new Date(2027, 0, 5))).toBe("2027-01-05");
});
