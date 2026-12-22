export function parseAppointmentDate(value) {
  if (!value) return null;

  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAppointmentDate(value, options = {}) {
  const date = parseAppointmentDate(value);
  if (!date) return "Date not available";

  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(date);
}

export function isUpcomingAppointment(value, now = new Date()) {
  const date = parseAppointmentDate(value);
  if (!date) return false;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return date >= today;
}

export function sortAppointmentsByDate(appointments, descending = false) {
  return [...appointments].sort((a, b) => {
    const first = parseAppointmentDate(a.date)?.getTime() || 0;
    const second = parseAppointmentDate(b.date)?.getTime() || 0;
    return descending ? second - first : first - second;
  });
}

export function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
