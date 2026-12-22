import DepartmentCard from "../components/DepartmentCard";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/Feedback";
import PageHeader from "../components/ui/PageHeader";
import useDepartments from "../hooks/useDepartments";

export default function AllDepartments() {
  const { departments, loading, error, reload } = useDepartments();

  return (
    <>
      <PageHeader
        eyebrow="Medical departments"
        title="Explore care by specialty"
        description="Choose an area of care to view matching doctor profiles from the current Medicio directory."
      />
      <section className="page-shell py-10 sm:py-14">
        {loading ? (
          <LoadingState label="Loading medical departments…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : departments.length === 0 ? (
          <EmptyState title="No departments are listed yet" description="Department listings will appear here when they become available." />
        ) : (
          <>
            <p className="mb-6 text-sm text-muted">Explore <strong className="text-navy-800">{departments.length}</strong> {departments.length === 1 ? "department" : "departments"}.</p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((department) => <DepartmentCard key={department._id} department={department} />)}
            </div>
          </>
        )}
      </section>
    </>
  );
}
