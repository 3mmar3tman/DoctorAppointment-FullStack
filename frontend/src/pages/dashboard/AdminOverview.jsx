import { useEffect, useState } from "react";
import { ArrowRight, Building2, Plus, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { ErrorState, LoadingState } from "../../components/ui/Feedback";
import { getDepartmentCount } from "../../services/departmentService";
import { getDoctorCount } from "../../services/doctorService";

export default function AdminOverview() {
  const [counts, setCounts] = useState({ doctors: 0, departments: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadCounts = async () => {
      setLoading(true);
      setError("");
      try {
        const [doctors, departments] = await Promise.all([
          getDoctorCount(controller.signal),
          getDepartmentCount(controller.signal),
        ]);
        setCounts({ doctors: doctors.count || 0, departments: departments.count || 0 });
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
      <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Administration overview</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Platform directory</h1><p className="mt-2 text-sm text-muted">Monitor the doctor and department records available through the current API.</p></div>
      {loading ? <LoadingState label="Loading directory totals…" /> : error ? <div className="mt-8"><ErrorState message={error} onRetry={() => setRequestVersion((version) => version + 1)} /></div> : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <Card className="relative overflow-hidden p-6"><div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-medical-50" /><div className="relative flex items-start justify-between"><div><p className="text-sm font-semibold text-muted">Total doctors</p><p className="mt-3 text-4xl font-extrabold text-navy-800">{counts.doctors}</p><Link to="/admin/doctors" className="mt-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600">Manage doctors<ArrowRight className="h-4 w-4" /></Link></div><span className="grid h-12 w-12 place-items-center rounded-xl bg-medical-50 text-medical-600"><Stethoscope className="h-6 w-6" /></span></div></Card>
          <Card className="relative overflow-hidden p-6"><div className="absolute -right-5 -top-5 h-28 w-28 rounded-full bg-teal-50" /><div className="relative flex items-start justify-between"><div><p className="text-sm font-semibold text-muted">Total departments</p><p className="mt-3 text-4xl font-extrabold text-navy-800">{counts.departments}</p><Link to="/admin/departments" className="mt-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600">Manage departments<ArrowRight className="h-4 w-4" /></Link></div><span className="grid h-12 w-12 place-items-center rounded-xl bg-teal-50 text-teal-600"><Building2 className="h-6 w-6" /></span></div></Card>
        </div>
      )}
      <section className="mt-9"><h2 className="text-xl font-extrabold text-navy-800">Quick actions</h2><div className="mt-5 grid gap-5 md:grid-cols-2"><Card className="flex flex-col items-start p-6 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-extrabold text-navy-800">Add a doctor profile</h3><p className="mt-2 text-sm leading-6 text-muted">Create a complete specialty and experience profile.</p></div><Button to="/admin/doctors/new" variant="outline" size="sm" className="mt-4 shrink-0 sm:ml-4 sm:mt-0"><Plus className="h-4 w-4" />Add doctor</Button></Card><Card className="flex flex-col items-start p-6 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-extrabold text-navy-800">Add a department</h3><p className="mt-2 text-sm leading-6 text-muted">Create a new named medical department.</p></div><Button to="/admin/departments/new" variant="outline" size="sm" className="mt-4 shrink-0 sm:ml-4 sm:mt-0"><Plus className="h-4 w-4" />Add department</Button></Card></div></section>
      <div className="mt-8 rounded-2xl border border-navy-100 bg-white p-5 text-sm leading-6 text-muted"><strong className="text-navy-800">Current management scope:</strong> the backend provides doctor and department creation and directory reads. Global appointment and user administration are not available.</div>
    </div>
  );
}
