import { useEffect, useState } from "react";
import { ArrowRight, Building2, Plus, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import AppointmentStats from "../../components/dashboard/AppointmentStats";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { ErrorState, LoadingState } from "../../components/ui/Feedback";
import { getAppointmentStats } from "../../services/appointmentService";
import { getDepartmentCount } from "../../services/departmentService";
import { getDoctorCount } from "../../services/doctorService";

const emptyStats = { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
const UNAVAILABLE_STATS_MESSAGE = "Appointment statistics are currently unavailable.";

export default function AdminOverview() {
  const [counts, setCounts] = useState({ doctors: 0, departments: 0, appointments: emptyStats });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadCounts = async () => {
      setLoading(true);
      setError("");
      setStatsError("");
      try {
        const [doctorsResult, departmentsResult, appointmentsResult] =
          await Promise.allSettled([
            getDoctorCount(controller.signal),
            getDepartmentCount(controller.signal),
            getAppointmentStats(controller.signal),
          ]);
        if (controller.signal.aborted) return;

        const directoryFailure =
          doctorsResult.status === "rejected"
            ? doctorsResult.reason
            : departmentsResult.status === "rejected"
            ? departmentsResult.reason
            : null;

        if (directoryFailure) {
          setError(directoryFailure.message || "Unable to load directory totals.");
          return;
        }

        const appointments =
          appointmentsResult.status === "fulfilled"
            ? appointmentsResult.value
            : null;

        setCounts({
          doctors: doctorsResult.value?.count || 0,
          departments: departmentsResult.value?.count || 0,
          appointments: appointments
            ? {
                total: appointments.total || 0,
                pending: appointments.pending || 0,
                confirmed: appointments.confirmed || 0,
                completed: appointments.completed || 0,
                cancelled: appointments.cancelled || 0,
              }
            : emptyStats,
        });

        if (appointmentsResult.status === "rejected") {
          setStatsError(
            appointmentsResult.reason?.message || UNAVAILABLE_STATS_MESSAGE
          );
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") setError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    loadCounts();
    return () => controller.abort();
  }, [requestVersion]);

  return (
    <div>
      <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Administration overview</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Platform directory</h1><p className="mt-2 text-sm text-muted">Monitor doctors, departments, and appointment activity across the platform.</p></div>
      {loading ? <LoadingState label="Loading directory totals…" /> : error ? <div className="mt-8"><ErrorState message={error} onRetry={() => setRequestVersion((version) => version + 1)} /></div> : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <Card className="relative overflow-hidden p-6"><div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-medical-50" /><div className="relative flex items-start justify-between"><div><p className="text-sm font-semibold text-muted">Total doctors</p><p className="mt-3 text-4xl font-extrabold text-navy-800">{counts.doctors}</p><Link to="/admin/doctors" className="mt-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600">Manage doctors<ArrowRight className="h-4 w-4" /></Link></div><span className="grid h-12 w-12 place-items-center rounded-xl bg-medical-50 text-medical-600"><Stethoscope className="h-6 w-6" /></span></div></Card>
            <Card className="relative overflow-hidden p-6"><div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-teal-50" /><div className="relative flex items-start justify-between"><div><p className="text-sm font-semibold text-muted">Total departments</p><p className="mt-3 text-4xl font-extrabold text-navy-800">{counts.departments}</p><Link to="/admin/departments" className="mt-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600">Manage departments<ArrowRight className="h-4 w-4" /></Link></div><span className="grid h-12 w-12 place-items-center rounded-xl bg-teal-50 text-teal-600"><Building2 className="h-6 w-6" /></span></div></Card>
          </div>
          <AppointmentStats
            stats={counts.appointments}
            error={statsError}
            onRetry={() => setRequestVersion((version) => version + 1)}
          />
          <div className="mt-5 flex justify-end">
            <Link to="/admin/appointments" className="inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600">Manage appointments<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </>
      )}
      <section className="mt-9"><h2 className="text-xl font-extrabold text-navy-800">Quick actions</h2><div className="mt-5 grid gap-5 md:grid-cols-2"><Card className="flex flex-col items-start p-6 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-extrabold text-navy-800">Add a doctor profile</h3><p className="mt-2 text-sm leading-6 text-muted">Create a complete specialty and experience profile.</p></div><Button to="/admin/doctors/new" variant="outline" size="sm" className="mt-4 shrink-0 sm:ml-4 sm:mt-0"><Plus className="h-4 w-4" />Add doctor</Button></Card><Card className="flex flex-col items-start p-6 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-extrabold text-navy-800">Add a department</h3><p className="mt-2 text-sm leading-6 text-muted">Create a new named medical department.</p></div><Button to="/admin/departments/new" variant="outline" size="sm" className="mt-4 shrink-0 sm:ml-4 sm:mt-0"><Plus className="h-4 w-4" />Add department</Button></Card></div></section>
      <div className="mt-8 rounded-2xl border border-navy-100 bg-white p-5 text-sm leading-6 text-muted"><strong className="text-navy-800">Current management scope:</strong> administrators can manage doctor and department records and review and update appointment statuses. User account administration is not available.</div>
    </div>
  );
}
