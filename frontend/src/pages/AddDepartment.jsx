import { useState } from "react";
import { ArrowLeft, Building2, Info } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { InlineError } from "../components/ui/Feedback";
import FormField from "../components/ui/FormField";
import { createDepartment } from "../services/departmentService";

export default function AddDepartment() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Enter a department name.");
      return;
    }
    setSubmitting(true);
    try {
      await createDepartment(name.trim());
      toast.success("The department was added successfully.");
      navigate("/admin/departments");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/admin/departments" className="mb-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600"><ArrowLeft className="h-4 w-4" />Back to department management</Link>
      <div className="mb-7"><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Department management</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Add a department</h1><p className="mt-2 text-sm text-muted">Create a new specialty entry for the public department directory.</p></div>
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <InlineError message={error} />}
          <FormField id="department-name" label="Department name" name="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Cardiology" required />
          <div className="flex items-start gap-3 rounded-xl bg-medical-50 p-4 text-xs leading-6 text-medical-700"><Info className="mt-0.5 h-4 w-4 shrink-0" /><p>The current API supports creating a department name only. Description, image, editing, and deletion controls require additional backend support.</p></div>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end"><Button to="/admin/departments" variant="outline">Cancel</Button><Button type="submit" loading={submitting}><Building2 className="h-4 w-4" />{submitting ? "Adding department…" : "Add department"}</Button></div>
        </form>
      </Card>
    </div>
  );
}
