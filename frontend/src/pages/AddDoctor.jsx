import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, FileImage, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { InlineError } from "../components/ui/Feedback";
import FormField from "../components/ui/FormField";
import { createDoctor } from "../services/doctorService";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const emptyForm = { name: "", specialty: "", experienceYears: "", description: "", image: null };

export default function AddDoctor() {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const fileInput = useRef(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setError("");
    setSuccess("");
    if (name === "image") {
      const file = files?.[0];
      if (!file) return;
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setError("Choose a JPEG, PNG, or WebP image.");
        event.target.value = "";
        return;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        setError("The profile image must be 2 MB or smaller.");
        event.target.value = "";
        return;
      }
      setForm((current) => ({ ...current, image: file }));
      setPreview(URL.createObjectURL(file));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!form.image) {
      setError("A doctor profile image is required.");
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("specialty", form.specialty);
      formData.append("experienceYears", form.experienceYears);
      formData.append("description", form.description);
      formData.append("image", form.image);
      const doctor = await createDoctor(formData);
      const message = `Dr. ${doctor.name} was added to the directory.`;
      toast.success(message);
      setSuccess(message);
      setForm(emptyForm);
      setPreview(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/admin/doctors" className="mb-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600"><ArrowLeft className="h-4 w-4" />Back to doctor management</Link>
      <div className="mb-7"><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">Doctor management</p><h1 className="mt-2 text-3xl font-extrabold text-navy-800">Add a new doctor</h1><p className="mt-2 text-sm leading-6 text-muted">Create a complete public profile for the doctor directory.</p></div>
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <div className="grid gap-8 md:grid-cols-[220px_1fr]">
            <div>
              <div className="mx-auto grid aspect-square w-full max-w-[220px] place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-navy-100 bg-navy-50 text-navy-600">
                {preview ? <img src={preview} className="h-full w-full object-cover object-top" alt="New doctor profile preview" /> : <div className="p-6 text-center"><FileImage className="mx-auto h-10 w-10" aria-hidden="true" /><p className="mt-3 text-xs leading-5 text-muted">Doctor image preview</p></div>}
              </div>
              <FormField id="doctor-image" label="Profile image" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleChange} ref={fileInput} required className="mt-5" hint="JPEG, PNG, or WebP. Maximum 2 MB." />
            </div>
            <div className="space-y-5">
              {error && <InlineError message={error} />}
              {success && <div className="flex items-start gap-3 rounded-xl border border-teal-100 bg-teal-50 p-4 text-sm text-teal-700" role="status"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /><p>{success} You can add another profile or return to doctor management.</p></div>}
              <FormField id="doctor-name" label="Full name" name="name" type="text" value={form.name} onChange={handleChange} placeholder="Doctor’s full name" autoComplete="off" required />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField id="doctor-specialty" label="Specialty" name="specialty" type="text" value={form.specialty} onChange={handleChange} placeholder="e.g. Cardiology" required />
                <FormField id="doctor-experience" label="Experience (years)" name="experienceYears" type="number" min="0" step="1" value={form.experienceYears} onChange={handleChange} placeholder="0" required />
              </div>
              <FormField id="doctor-description" label="Professional description" name="description" as="textarea" value={form.description} onChange={handleChange} placeholder="Describe the doctor’s focus, approach, and professional background…" required />
            </div>
          </div>
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end"><Button to="/admin/doctors" variant="outline">Cancel</Button><Button type="submit" loading={submitting}><UserPlus className="h-4 w-4" />{submitting ? "Adding doctor…" : "Add doctor"}</Button></div>
        </form>
      </Card>
    </div>
  );
}
