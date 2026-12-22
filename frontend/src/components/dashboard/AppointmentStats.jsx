import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  XCircle,
} from "lucide-react";
import { ErrorState, LoadingState } from "../ui/Feedback";
import Card from "../ui/Card";

const statCards = [
  {
    key: "total",
    label: "Total appointments",
    icon: CalendarCheck2,
    color: "bg-medical-50 text-medical-600",
  },
  {
    key: "pending",
    label: "Pending",
    icon: ClipboardList,
    color: "bg-amber-50 text-amber-700",
  },
  {
    key: "confirmed",
    label: "Confirmed",
    icon: CalendarClock,
    color: "bg-medical-50 text-medical-600",
  },
  {
    key: "completed",
    label: "Completed",
    icon: CheckCircle2,
    color: "bg-teal-50 text-teal-600",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    icon: XCircle,
    color: "bg-red-50 text-red-600",
  },
];

export default function AppointmentStats({
  stats = { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
  loading = false,
  error = "",
  onRetry,
}) {
  return (
    <section
      aria-labelledby="appointment-statistics-heading"
      className="mt-8"
    >
      <h2
        id="appointment-statistics-heading"
        className="text-xl font-extrabold text-navy-800"
      >
        Appointment statistics
      </h2>
      {loading ? (
        <LoadingState label="Loading appointment statistics…" compact />
      ) : error ? (
        <div className="mt-5">
          <ErrorState message={error} onRetry={onRetry} />
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statCards.map(({ key, label, icon: Icon, color }) => (
            <Card key={key} className="flex items-center gap-4 p-5">
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-2xl font-extrabold text-navy-800">
                  {stats?.[key] || 0}
                </p>
                <p className="mt-1 text-xs font-semibold text-muted">{label}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
