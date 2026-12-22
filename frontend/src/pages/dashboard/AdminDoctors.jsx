import { useMemo, useState } from "react";
import { Plus, Search, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import DoctorImage from "../../components/DoctorImage";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/Feedback";
import useDoctors from "../../hooks/useDoctors";

export default function AdminDoctors() {
  const { doctors, loading, error, reload } = useDoctors();
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => doctors.filter((doctor) => `${doctor.name || ""} ${doctor.specialty || ""}`.toLowerCase().includes(search.trim().toLowerCase())), [doctors, search]);

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Directory management</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Manage doctors</h1><p className="mt-2 text-sm text-muted">Review current doctor records and add new public profiles.</p></div><Button to="/admin/doctors/new"><Plus className="h-4 w-4" />Add doctor</Button></div>
      <div className="relative mt-7 max-w-md"><label htmlFor="admin-doctor-search" className="sr-only">Search doctor records</label><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input id="admin-doctor-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="form-input pl-10" placeholder="Search doctor records…" /></div>
      <div className="mt-6">
        {loading ? <LoadingState label="Loading doctor records…" /> : error ? <ErrorState message={error} onRetry={reload} /> : doctors.length === 0 ? <EmptyState icon={Stethoscope} title="No doctor records yet" description="Add the first doctor profile to begin building the directory." action={<Button to="/admin/doctors/new">Add doctor</Button>} /> : filtered.length === 0 ? <EmptyState icon={Search} title="No matching doctor records" description="Try another name or specialty, or clear your search." action={<Button variant="outline" onClick={() => setSearch("")}>Clear search</Button>} /> : (
          <>
            <p className="mb-4 text-sm text-muted">Showing {filtered.length} of {doctors.length} doctor records.</p>
            <Card className="hidden overflow-hidden md:block"><div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse"><caption className="sr-only">Doctor directory records</caption><thead className="border-b border-navy-100 bg-navy-50/60"><tr><th scope="col" className="table-heading">Doctor</th><th scope="col" className="table-heading">Specialty</th><th scope="col" className="table-heading">Experience</th><th scope="col" className="table-heading"><span className="sr-only">Actions</span></th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((doctor) => <tr key={doctor._id} className="transition hover:bg-canvas/70"><td className="table-cell"><div className="flex items-center gap-3"><DoctorImage doctor={doctor} className="h-11 w-11 shrink-0 rounded-xl object-top" iconClassName="h-5 w-5" /><span className="font-bold text-navy-800">Dr. {doctor.name}</span></div></td><td className="table-cell"><Badge tone="blue">{doctor.specialty || "Not provided"}</Badge></td><td className="table-cell">{doctor.experienceYears ?? "—"}{doctor.experienceYears !== undefined && " years"}</td><td className="table-cell text-right"><Link to={`/doctor/${doctor._id}`} className="rounded text-sm font-bold text-medical-600 hover:text-teal-600">View public profile</Link></td></tr>)}</tbody></table></div></Card>
            <div className="space-y-4 md:hidden">{filtered.map((doctor) => <Card key={doctor._id} className="p-5"><div className="flex items-center gap-4"><DoctorImage doctor={doctor} className="h-16 w-16 shrink-0 rounded-xl object-top" iconClassName="h-7 w-7" /><div className="min-w-0"><h2 className="truncate font-extrabold text-navy-800">Dr. {doctor.name}</h2><p className="mt-1 text-sm text-muted">{doctor.specialty}</p></div></div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-xs text-muted">{doctor.experienceYears ?? "—"} years experience</span><Link to={`/doctor/${doctor._id}`} className="rounded text-sm font-bold text-medical-600">View profile</Link></div></Card>)}</div>
          </>
        )}
      </div>
    </div>
  );
}
