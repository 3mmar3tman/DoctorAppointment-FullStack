import { ArrowRight } from "lucide-react";
import DoctorCard from "./DoctorCard";
import Button from "./ui/Button";
import { EmptyState, ErrorState, LoadingState } from "./ui/Feedback";
import SectionHeading from "./ui/SectionHeading";

export default function Doctors({ doctors, loading, error, onRetry }) {
  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="page-shell">
        <SectionHeading
          eyebrow="Meet your specialists"
          title="Care begins with the right doctor"
          description="Browse current doctor profiles, learn about their specialty and experience, and choose the right next step for you."
        />
        <div className="mt-10">
          {loading ? (
            <LoadingState label="Loading doctor profiles…" />
          ) : error ? (
            <ErrorState message={error} onRetry={onRetry} />
          ) : doctors.length === 0 ? (
            <EmptyState title="No doctor profiles are listed yet" description="Please check back when doctor profiles become available." />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.slice(0, 3).map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} />)}
            </div>
          )}
        </div>
        {!loading && !error && doctors.length > 0 && (
          <div className="mt-10 text-center"><Button to="/doctors" variant="primary">Meet all doctors <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button></div>
        )}
      </div>
    </section>
  );
}
