import { CalendarClock, CheckCircle2, HelpCircle } from "lucide-react";
import { isUpcomingAppointment, parseAppointmentDate } from "../../utils/dates";
import Badge from "../ui/Badge";

export default function AppointmentStatus({ date }) {
  if (!parseAppointmentDate(date)) {
    return <Badge tone="gray"><HelpCircle className="h-3.5 w-3.5" />Date unavailable</Badge>;
  }
  return isUpcomingAppointment(date) ? (
    <Badge tone="teal"><CalendarClock className="h-3.5 w-3.5" />Upcoming</Badge>
  ) : (
    <Badge tone="gray"><CheckCircle2 className="h-3.5 w-3.5" />Past</Badge>
  );
}
