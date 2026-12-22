import { CalendarClock, CheckCircle2, Clock, HelpCircle, XCircle } from "lucide-react";
import {
  getAppointmentStatusLabel,
  normalizeAppointmentStatus,
} from "../../utils/appointmentStatus";
import { isUpcomingAppointment, parseAppointmentDate } from "../../utils/dates";
import Badge from "../ui/Badge";

const statusPresentation = {
  pending: { tone: "amber", icon: Clock },
  confirmed: { tone: "blue", icon: CalendarClock },
  completed: { tone: "teal", icon: CheckCircle2 },
  cancelled: { tone: "red", icon: XCircle },
};

export default function AppointmentStatus({ date, status }) {
  if (status !== undefined) {
    const normalized = normalizeAppointmentStatus(status);
    const { tone, icon: Icon } = statusPresentation[normalized];
    return (
      <Badge tone={tone}>
        <Icon className="h-3.5 w-3.5" />
        {getAppointmentStatusLabel(normalized)}
      </Badge>
    );
  }

  if (!parseAppointmentDate(date)) {
    return <Badge tone="gray"><HelpCircle className="h-3.5 w-3.5" />Date unavailable</Badge>;
  }

  return isUpcomingAppointment(date) ? (
    <Badge tone="teal"><CalendarClock className="h-3.5 w-3.5" />Upcoming</Badge>
  ) : (
    <Badge tone="gray"><CheckCircle2 className="h-3.5 w-3.5" />Past</Badge>
  );
}
