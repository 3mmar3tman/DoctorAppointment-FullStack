import { useCallback, useMemo, useState } from "react";
import { CalendarDays, Eye, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import AppointmentDetails from "../components/dashboard/AppointmentDetails";
import AppointmentStatus from "../components/dashboard/AppointmentStatus";
import DoctorImage from "../components/DoctorImage";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { EmptyState, ErrorState, InlineError, LoadingState } from "../components/ui/Feedback";
import Modal from "../components/ui/Modal";
import useAppointments from "../hooks/useAppointments";
import { cancelAppointment } from "../services/appointmentService";
import {
  canCancelAppointment,
  normalizeAppointmentStatus,
} from "../utils/appointmentStatus";
import { formatAppointmentDate, isUpcomingAppointment, sortAppointmentsByDate } from "../utils/dates";

export default function MyAppointments() {
  const { appointments, loading, error, reload } = useAppointments();
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState("");

  const filteredAppointments = useMemo(() => {
    const filtered = appointments.filter((appointment) => {
      if (filter === "upcoming") return isUpcomingAppointment(appointment.date);
      if (filter === "past") return !isUpcomingAppointment(appointment.date);
      return true;
    });
    return sortAppointmentsByDate(filtered, filter === "past");
  }, [appointments, filter]);

  const openCancel = (appointment) => {
    if (!canCancelAppointment(appointment)) return;
    setActionError("");
    setCancelTarget(appointment);
  };

  const closeDetails = useCallback(() => setSelected(null), []);
  const closeCancel = useCallback(() => {
    if (!cancelling) {
      setCancelTarget(null);
      setActionError("");
    }
  }, [cancelling]);

  const handleCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    setActionError("");
    try {
      await cancelAppointment(cancelTarget._id);
      setCancelTarget(null);
      reload();
      toast.success("Appointment cancelled successfully.");
    } catch (requestError) {
      if (requestError.status === 409) {
        setSelected(null);
        setCancelTarget(null);
        reload();
      }
      setActionError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setCancelling(false);
    }
  };

  const allCount = appointments.length;
  const upcomingCount = appointments.filter((appointment) => isUpcomingAppointment(appointment.date)).length;
  const pastCount = allCount - upcomingCount;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Your schedule</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">My appointments</h1><p className="mt-2 text-sm leading-6 text-muted">Review the doctor, preferred date, and status for each of your requests.</p></div>
        <Button to="/add-appointment"><Plus className="h-4 w-4" />New appointment</Button>
      </div>
      <div className="mt-7 flex gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="Filter appointments">
        {[["all", allCount], ["upcoming", upcomingCount], ["past", pastCount]].map(([item, count]) => (
          <button key={item} type="button" onClick={() => setFilter(item)} aria-pressed={filter === item} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold capitalize transition ${filter === item ? "bg-navy-800 text-white" : "border border-navy-100 bg-white text-muted hover:text-navy-800"}`}>
            {item}<span className="ml-2 text-xs opacity-70">{count}</span>
          </button>
        ))}
      </div>
      <div className="mt-6">
        {loading ? <LoadingState label="Loading your appointments…" /> : error ? <ErrorState message={error} onRetry={reload} /> : appointments.length === 0 ? <EmptyState icon={CalendarDays} title="You have no appointments yet" description="Find a doctor and request your first appointment to see it here." action={<Button to="/doctors">Find a doctor</Button>} /> : filteredAppointments.length === 0 ? <EmptyState icon={CalendarDays} title={`No ${filter} appointments`} description="Choose another filter to view the rest of your appointment history." action={<Button variant="outline" onClick={() => setFilter("all")}>Show all appointments</Button>} /> : (
          <div className="space-y-4">
            {filteredAppointments.map((appointment) => {
              const status = normalizeAppointmentStatus(appointment.status);
              return (
                <Card key={appointment._id} className="p-5 transition hover:border-teal-500/30 sm:p-6">
                  <div className="flex flex-col gap-5 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <DoctorImage doctor={appointment.doctor} className="h-20 w-20 shrink-0 rounded-2xl object-top" iconClassName="h-8 w-8" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-extrabold text-navy-800">{appointment.doctor ? `Dr. ${appointment.doctor.name}` : "Doctor unavailable"}</h2>
                          <AppointmentStatus status={status} />
                        </div>
                        <p className="mt-1 text-sm text-muted">{appointment.doctor?.specialty || "Specialty unavailable"}</p>
                        <p className="mt-2 text-sm font-semibold text-navy-700">{formatAppointmentDate(appointment.date)}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2 md:justify-end">
                      <Button variant="outline" size="sm" onClick={() => setSelected(appointment)}><Eye className="h-4 w-4" />View details</Button>
                      {canCancelAppointment(appointment) && (
                        <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => openCancel(appointment)} aria-label={`Cancel appointment with ${appointment.doctor?.name || "unavailable doctor"}`}>
                          <Trash2 className="h-4 w-4" />Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                  {appointment.reason && <p className="mt-4 line-clamp-1 border-t border-slate-100 pt-4 text-sm text-muted"><span className="font-semibold text-navy-700">Reason:</span> {appointment.reason}</p>}
                </Card>
              );
            })}
          </div>
        )}
      </div>
      <Modal
        open={Boolean(selected)}
        onClose={closeDetails}
        title="Appointment details"
        footer={
          <>
            <Button variant="outline" onClick={closeDetails}>Close</Button>
            {selected && canCancelAppointment(selected) && (
              <Button variant="danger" onClick={() => { setSelected(null); openCancel(selected); }}>Cancel appointment</Button>
            )}
          </>
        }
      >
        {selected && <AppointmentDetails appointment={selected} />}
      </Modal>
      <Modal
        open={Boolean(cancelTarget)}
        onClose={closeCancel}
        title="Cancel this appointment?"
        footer={
          <>
            <Button variant="outline" onClick={closeCancel} disabled={cancelling}>Keep appointment</Button>
            <Button variant="danger" loading={cancelling} onClick={handleCancel}>{cancelling ? "Cancelling…" : "Yes, cancel appointment"}</Button>
          </>
        }
      >
        {actionError && <div className="mb-4"><InlineError message={actionError} /></div>}
        <p className="text-sm leading-7 text-muted">
          This will mark your appointment with <strong className="text-navy-800">{cancelTarget?.doctor ? `Dr. ${cancelTarget.doctor.name}` : "this doctor"}</strong> requested for <strong className="text-navy-800">{formatAppointmentDate(cancelTarget?.date)}</strong> as cancelled. Cancelled appointments cannot be restored.
        </p>
      </Modal>
    </div>
  );
}
