import { Building2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "../../components/ui/Feedback";
import useDepartments from "../../hooks/useDepartments";

export default function AdminDepartments() {
  const { departments, loading, error, reload } = useDepartments();

  return (
    <div>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Directory management</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Manage departments</h1><p className="mt-2 text-sm text-muted">Review medical department records and add named specialties.</p></div><Button to="/admin/departments/new"><Plus className="h-4 w-4" />Add department</Button></div>
      <div className="mt-8">
        {loading ? <LoadingState label="Loading department records…" /> : error ? <ErrorState message={error} onRetry={reload} /> : departments.length === 0 ? <EmptyState icon={Building2} title="No department records yet" description="Add the first named department to begin building the directory." action={<Button to="/admin/departments/new">Add department</Button>} /> : (
          <>
            <p className="mb-4 text-sm text-muted">{departments.length} {departments.length === 1 ? "department" : "departments"} in the current directory.</p>
            <Card className="hidden overflow-hidden md:block"><div className="overflow-x-auto"><table className="w-full min-w-[640px] border-collapse"><caption className="sr-only">Medical department records</caption><thead className="border-b border-navy-100 bg-navy-50/60"><tr><th scope="col" className="table-heading">Department</th><th scope="col" className="table-heading">Description</th><th scope="col" className="table-heading"><span className="sr-only">Actions</span></th></tr></thead><tbody className="divide-y divide-slate-100">{departments.map((department) => <tr key={department._id} className="transition hover:bg-canvas/70"><td className="table-cell"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-600"><Building2 className="h-5 w-5" /></span><span className="font-bold text-navy-800">{department.name}</span></div></td><td className="table-cell max-w-md"><p className="line-clamp-2 leading-6 text-muted">{department.description || "No description provided."}</p></td><td className="table-cell text-right"><Link to={`/doctors?specialty=${encodeURIComponent(department.name)}`} className="rounded text-sm font-bold text-medical-600 hover:text-teal-600">View doctors</Link></td></tr>)}</tbody></table></div></Card>
            <div className="grid gap-4 sm:grid-cols-2 md:hidden">{departments.map((department) => <Card key={department._id} className="p-5"><Building2 className="h-6 w-6 text-teal-500" /><h2 className="mt-4 font-extrabold text-navy-800">{department.name}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{department.description || "No description provided."}</p><Link to={`/doctors?specialty=${encodeURIComponent(department.name)}`} className="mt-4 inline-block rounded text-sm font-bold text-medical-600">View doctors</Link></Card>)}</div>
          </>
        )}
      </div>
      <div className="mt-6 rounded-xl border border-medical-100 bg-medical-50 p-4 text-xs leading-6 text-medical-700">Department editing, deletion, image uploads, and description creation require backend endpoints or handler support that is not currently available.</div>
    </div>
  );
}
