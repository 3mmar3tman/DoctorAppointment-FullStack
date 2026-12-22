import { useContext, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarCheck2, CalendarDays, CheckCircle2, Info, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import DoctorImage from "../components/DoctorImage";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { ErrorState, InlineError, LoadingState } from "../components/ui/Feedback";
import FormField from "../components/ui/FormField";
import PageHeader from "../components/ui/PageHeader";
import { AuthContext } from "../context/AuthContext";
import useDoctors from "../hooks/useDoctors";
import { bookAppointment } from "../services/appointmentService";
import { localDateInputValue } from "../utils/dates";

export default function AddAppointment() {
  const { user } = useContext(AuthContext);
  const { doctors, loading, error, reload } = useDoctors();
  const [searchParams] = useSearchParams();
  const requestedDoctor = searchParams.get("doctor") || "";
  const [form, setForm] = useState({ doctor: requestedDoctor, date: "", reason: "" });
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && requestedDoctor) {
      const doctorExists = doctors.some((doctor) => doctor._id === requestedDoctor);
      setForm((current) => ({ ...current, doctor: doctorExists ? requestedDoctor : "" }));
    }
  }, [doctors, loading, requestedDoctor]);

  const selectedDoctor = doctors.find((doctor) => doctor._id === form.doctor);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");
    setSubmitting(true);
    try {
      await bookAppointment(form);
      toast.success("Your appointment request was added successfully.");
      setForm({ doctor: "", date: "", reason: "" });
      navigate(user?.role === "admin" ? "/my-appointments" : "/dashboard/appointments");
    } catch (requestError) {
      setSubmitError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Appointment booking" title="Request your next appointment" description="Choose a doctor and preferred date, then share a brief reason for your visit." />
      <section className="page-shell grid items-start gap-8 py-10 sm:py-12 lg:grid-cols-[1fr_360px]">
        <Card className="p-6 sm:p-8">
          {loading ? (
            <LoadingState label="Loading available doctor profiles…" />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {submitError && <InlineError message={submitError} />}
              <FormField id="appointment-doctor" label="Doctor" as="select" name="doctor" value={form.doctor} onChange={handleChange} required>
                <option value="">Select a doctor</option>
                {doctors.map((doctor) => <option key={doctor._id} value={doctor._id}>Dr. {doctor.name} — {doctor.specialty}</option>)}
              </FormField>
              {doctors.length === 0 && <p className="-mt-3 text-sm text-muted">No doctor profiles are currently available for booking.</p>}
              {selectedDoctor && (
                <div className="flex items-center gap-4 rounded-2xl bg-navy-50 p-4">
                  <DoctorImage doctor={selectedDoctor} className="h-16 w-16 shrink-0 rounded-xl object-top" iconClassName="h-7 w-7" />
                  <div><p className="font-extrabold text-navy-800">Dr. {selectedDoctor.name}</p><p className="mt-1 text-sm text-muted">{selectedDoctor.specialty}</p></div>
                </div>
              )}
              <FormField id="appointment-date" label="Preferred date" type="date" name="date" value={form.date} onChange={handleChange} min={localDateInputValue()} required hint="Choose the date on which you would like to request your visit." />
              <FormField id="appointment-reason" label="Reason for visit" as="textarea" name="reason" value={form.reason} onChange={handleChange} placeholder="Briefly describe your symptoms, concern, or reason for the consultation…" maxLength={1000} required hint="Share enough context to make the purpose of your visit clear." />
              <div className="flex items-start gap-3 rounded-xl bg-medical-50 p-4 text-xs leading-6 text-medical-700"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><p>This submits an appointment request for the selected date. The current service does not provide time-slot selection or an appointment status.</p></div>
              <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!doctors.length}>
                {!submitting && <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />}{submitting ? "Submitting request…" : "Request appointment"}
              </Button>
            </form>
          )}
        </Card>
        <aside className="space-y-5">
          <div className="rounded-2xl bg-navy-800 p-7 text-white"><CalendarDays className="h-7 w-7 text-teal-500" aria-hidden="true" /><h2 className="mt-5 text-xl font-extrabold">What happens next?</h2><ul className="mt-5 space-y-4 text-sm leading-6 text-slate-300"><li className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-500" />Your request is added to your account.</li><li className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-500" />Review the doctor, date, and visit reason in your dashboard.</li><li className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-500" />You can cancel your own request if your plans change.</li></ul></div>
          <div className="flex gap-3 rounded-2xl border border-navy-100 bg-white p-5 text-sm leading-6 text-muted"><ShieldCheck className="h-5 w-5 shrink-0 text-teal-500" aria-hidden="true" /><p>Your appointment list is available only through your authenticated account.</p></div>
        </aside>
      </section>
    </>
  );
}
