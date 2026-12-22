import { ArrowRight } from "lucide-react";
import DepartmentCard from "./DepartmentCard";
import Button from "./ui/Button";
import { EmptyState, ErrorState, LoadingState } from "./ui/Feedback";
import SectionHeading from "./ui/SectionHeading";

export default function Departments({ departments, loading, error, onRetry }) {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="page-shell">
        <SectionHeading
          eyebrow="Care by specialty"
          title="Find the right department"
          description="Start with the area of care you need, then explore the doctor profiles currently available in that specialty."
        />
        <div className="mt-10">
          {loading ? (
            <LoadingState label="Loading medical departments…" />
          ) : error ? (
            <ErrorState message={error} onRetry={onRetry} />
          ) : departments.length === 0 ? (
            <EmptyState title="No departments are listed yet" description="Department listings will appear here when they become available." />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {departments.slice(0, 6).map((department) => <DepartmentCard key={department._id} department={department} />)}
            </div>
          )}
        </div>
        {!loading && !error && departments.length > 0 && (
          <div className="mt-10 text-center"><Button to="/departments" variant="outline">View all departments <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button></div>
        )}
      </div>
    </section>
  );
}
