import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Award, BookOpenText, CalendarDays, Stethoscope } from "lucide-react";
import DoctorImage from "../components/DoctorImage";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/Feedback";
import { getDoctor, getDoctorsBySpecialty } from "../services/doctorService";

export default function DoctorDetails() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [relatedDoctors, setRelatedDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadDoctor = async () => {
      setLoading(true);
      setError("");
      setDoctor(null);
      setRelatedDoctors([]);
      try {
        const data = await getDoctor(id, controller.signal);
        setDoctor(data);
        if (data.specialty) {
          try {
            const related = await getDoctorsBySpecialty(data.specialty, controller.signal);
            setRelatedDoctors(
              (Array.isArray(related) ? related : []).filter(
                (item) => item._id !== data._id && item.specialty?.toLowerCase() === data.specialty.toLowerCase()
              )
            );
          } catch (relatedError) {
            if (relatedError.name !== "AbortError") setRelatedDoctors([]);
          }
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") setError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadDoctor();
    return () => controller.abort();
  }, [id, requestVersion]);

  if (loading) {
    return <div className="page-shell py-16"><LoadingState label="Loading doctor profile…" /></div>;
  }

  if (error || !doctor) {
    return <div className="page-shell py-16"><ErrorState title="Doctor profile unavailable" message={error || "This doctor profile could not be found."} onRetry={() => setRequestVersion((version) => version + 1)} /><Button to="/doctors" variant="ghost" className="mt-6"><ArrowLeft className="h-4 w-4" />Back to doctors</Button></div>;
  }

  return (
    <>
      <section className="border-b border-navy-100 bg-white">
        <div className="page-shell py-6">
          <Link to="/doctors" className="inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to doctor directory</Link>
        </div>
      </section>
      <section className="page-shell py-10 sm:py-14">
        <Card className="overflow-hidden">
          <div className="grid lg:grid-cols-[360px_1fr]">
            <div className="bg-gradient-to-br from-navy-50 to-teal-50 p-6 sm:p-8">
              <DoctorImage doctor={doctor} className="mx-auto aspect-square w-full max-w-[320px] rounded-2xl object-top shadow-card" iconClassName="h-24 w-24" />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-10">
              {doctor.specialty && <Badge tone="blue" className="self-start"><Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />{doctor.specialty}</Badge>}
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">Dr. {doctor.name}</h1>
              {doctor.experienceYears !== undefined && doctor.experienceYears !== null && (
                <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-muted"><Award className="h-5 w-5 text-gold" aria-hidden="true" />{doctor.experienceYears} {Number(doctor.experienceYears) === 1 ? "year" : "years"} of professional experience</p>
              )}
              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-navy-800"><BookOpenText className="h-4 w-4 text-teal-500" aria-hidden="true" />About this specialist</h2>
                <p className="mt-3 whitespace-pre-line leading-7 text-muted">{doctor.description || "No professional description has been added to this profile yet."}</p>
              </div>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button to={`/add-appointment?doctor=${doctor._id}`} size="lg"><CalendarDays className="h-5 w-5" aria-hidden="true" />Book an appointment</Button>
                <Button to={`/doctors?specialty=${encodeURIComponent(doctor.specialty || "")}`} variant="outline" size="lg">Explore this specialty</Button>
              </div>
            </div>
          </div>
        </Card>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_320px]">
          <section>
            <h2 className="text-2xl font-extrabold text-navy-800">Other {doctor.specialty || "related"} doctors</h2>
            <p className="mt-2 text-sm text-muted">Explore other available profiles in the same specialty.</p>
            <div className="mt-6">
              {relatedDoctors.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {relatedDoctors.map((related) => (
                    <Link key={related._id} to={`/doctor/${related._id}`} className="surface-card group flex items-center gap-4 p-4 transition hover:border-teal-500/40 hover:shadow-lift">
                      <DoctorImage doctor={related} className="h-20 w-20 shrink-0 rounded-xl object-top" iconClassName="h-8 w-8" />
                      <div className="min-w-0 flex-1"><h3 className="truncate font-extrabold text-navy-800 group-hover:text-teal-600">Dr. {related.name}</h3><p className="mt-1 text-xs text-muted">{related.specialty}</p>{related.experienceYears !== undefined && <p className="mt-1 text-xs text-muted">{related.experienceYears} years of experience</p>}</div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-teal-500" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : <EmptyState title="No other doctors in this specialty" description="There are no additional matching profiles in the current directory." />}
            </div>
          </section>
          <aside className="h-fit rounded-2xl bg-navy-800 p-6 text-white">
            <CalendarDays className="h-7 w-7 text-teal-500" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-extrabold">Plan your visit</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">Select your preferred date and tell the doctor what you would like to discuss.</p>
            <Button to={`/add-appointment?doctor=${doctor._id}`} variant="secondary" className="mt-6 w-full">Request an appointment</Button>
          </aside>
        </div>
      </section>
    </>
  );
}
