import { useContext } from "react";
import { ArrowRight, CalendarCheck2, CalendarClock, CalendarDays, History } from "lucide-react";
import { Link } from "react-router-dom";
import AppointmentStatus from "../../components/dashboard/AppointmentStatus";
import DoctorImage from "../../components/DoctorImage";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/Feedback";
import { AuthContext } from "../../context/AuthContext";
import useAppointments from "../../hooks/useAppointments";
import { normalizeAppointmentStatus } from "../../utils/appointmentStatus";
import { formatAppointmentDate, isUpcomingAppointment, sortAppointmentsByDate } from "../../utils/dates";

export default function PatientOverview() {
  const { user } = useContext(AuthContext);
  const { appointments, loading, error, reload } = useAppointments();
  const upcoming = sortAppointmentsByDate(appointments.filter((appointment) => isUpcomingAppointment(appointment.date)));
  const pastCount = appointments.length - upcoming.length;
  const stats = [
    { label: "Total appointments", value: appointments.length, icon: CalendarCheck2, color: "bg-medical-50 text-medical-600" },
    { label: "Upcoming", value: upcoming.length, icon: CalendarClock, color: "bg-teal-50 text-teal-600" },
    { label: "Past or undated", value: pastCount, icon: History, color: "bg-slate-100 text-slate-600" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Patient overview</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Good to see you{user?.name ? `, ${user.name}` : ""}</h1><p className="mt-2 text-sm text-muted">Here is a clear view of your appointment activity.</p></div>
        <Button to="/add-appointment"><CalendarCheck2 className="h-4 w-4" />Book appointment</Button>
      </div>
      {loading ? <LoadingState label="Loading your overview…" /> : error ? <div className="mt-8"><ErrorState message={error} onRetry={reload} /></div> : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {stats.map(({ label, value, icon: Icon, color }) => <Card key={label} className="flex items-center gap-4 p-5"><span className={`grid h-12 w-12 place-items-center rounded-xl ${color}`}><Icon className="h-6 w-6" /></span><div><p className="text-2xl font-extrabold text-navy-800">{value}</p><p className="mt-1 text-xs font-semibold text-muted">{label}</p></div></Card>)}
          </div>
          <section className="mt-8">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-extrabold text-navy-800">Upcoming appointments</h2><p className="mt-1 text-sm text-muted">Your next scheduled requests by preferred date.</p></div>{appointments.length > 0 && <Link to="/dashboard/appointments" className="hidden items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600 sm:inline-flex">View all<ArrowRight className="h-4 w-4" /></Link>}</div>
            {upcoming.length === 0 ? <EmptyState icon={CalendarDays} title="No upcoming appointments" description={appointments.length ? "Your current appointment history has no upcoming dates." : "When you request an appointment, it will appear here."} action={<Button to="/add-appointment">Find a time to visit</Button>} /> : (
              <div className="space-y-4">
                {upcoming.slice(0, 3).map((appointment) => <Link to="/dashboard/appointments" key={appointment._id} className="surface-card flex flex-col gap-4 p-5 transition hover:border-teal-500/40 hover:shadow-lift sm:flex-row sm:items-center"><DoctorImage doctor={appointment.doctor} className="h-16 w-16 shrink-0 rounded-xl object-top" iconClassName="h-7 w-7" /><div className="min-w-0 flex-1"><h3 className="font-extrabold text-navy-800">{appointment.doctor ? `Dr. ${appointment.doctor.name}` : "Doctor profile unavailable"}</h3><p className="mt-1 text-sm text-muted">{appointment.doctor?.specialty || "Specialty unavailable"}</p></div><div className="sm:text-right"><p className="text-sm font-bold text-navy-800">{formatAppointmentDate(appointment.date)}</p><div className="mt-2"><AppointmentStatus status={normalizeAppointmentStatus(appointment.status)} /></div></div></Link>)}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
