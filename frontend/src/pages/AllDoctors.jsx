import { useMemo } from "react";
import { Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import DoctorCard from "../components/DoctorCard";
import Button from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/Feedback";
import PageHeader from "../components/ui/PageHeader";
import useDoctors from "../hooks/useDoctors";

export default function AllDoctors() {
  const { doctors, loading, error, reload } = useDoctors();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const specialty = searchParams.get("specialty") || "";

  const specialties = useMemo(
    () => [...new Set(doctors.map((doctor) => doctor.specialty).filter(Boolean))].sort(),
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    const term = search.trim().toLowerCase();
    return doctors.filter((doctor) => {
      const matchesSearch = !term || `${doctor.name || ""} ${doctor.specialty || ""}`.toLowerCase().includes(term);
      const matchesSpecialty = !specialty || doctor.specialty?.toLowerCase() === specialty.toLowerCase();
      return matchesSearch && matchesSpecialty;
    });
  }, [doctors, search, specialty]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => setSearchParams({}, { replace: true });

  return (
    <>
      <PageHeader
        eyebrow="Doctor directory"
        title="Find the right specialist for you"
        description="Search current doctor profiles by name or specialty, then open a profile to learn more or request an appointment."
      />
      <section className="page-shell py-10 sm:py-12">
        <div className="surface-card mb-8 grid gap-4 p-4 sm:p-5 lg:grid-cols-[1fr_280px_auto] lg:items-end">
          <div>
            <label htmlFor="doctor-search" className="form-label">Search doctors</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input id="doctor-search" type="search" value={search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Search by doctor or specialty" className="form-input pl-11" />
            </div>
          </div>
          <div>
            <label htmlFor="specialty-filter" className="form-label">Specialty</label>
            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <select id="specialty-filter" value={specialty} onChange={(event) => updateFilter("specialty", event.target.value)} className="form-input appearance-none pl-11">
                <option value="">All specialties</option>
                {specialties.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
          </div>
          {(search || specialty) && <Button variant="ghost" onClick={clearFilters} className="lg:mb-0.5"><X className="h-4 w-4" aria-hidden="true" />Clear filters</Button>}
        </div>

        {loading ? (
          <LoadingState label="Loading the doctor directory…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : doctors.length === 0 ? (
          <EmptyState title="No doctor profiles are available" description="The directory is currently empty. Please check back later." />
        ) : filteredDoctors.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No doctors match your search"
            description="Try a different name or specialty, or clear your filters to see the full directory."
            action={<Button variant="outline" onClick={clearFilters}>Clear all filters</Button>}
          />
        ) : (
          <>
            <p className="mb-5 text-sm text-muted" role="status">Showing <strong className="text-navy-800">{filteredDoctors.length}</strong> {filteredDoctors.length === 1 ? "doctor" : "doctors"}{specialty && <> in <strong className="text-navy-800">{specialty}</strong></>}</p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDoctors.map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} />)}
            </div>
          </>
        )}
      </section>
    </>
  );
}
