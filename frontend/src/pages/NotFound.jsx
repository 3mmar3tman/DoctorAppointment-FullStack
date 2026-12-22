import { Compass } from "lucide-react";
import Button from "../components/ui/Button";

export default function NotFound() {
  return (
    <section className="page-shell flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <div className="rounded-3xl bg-teal-50 p-5 text-teal-600"><Compass className="h-10 w-10" aria-hidden="true" /></div>
      <p className="mt-6 text-sm font-extrabold uppercase tracking-[0.2em] text-teal-600">404 error</p>
      <h1 className="mt-3 text-4xl font-extrabold text-navy-800">This page is off the chart</h1>
      <p className="mt-4 max-w-md leading-7 text-muted">The page you requested does not exist or may have moved. Let’s get you back to a familiar place.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to="/">Return home</Button>
        <Button to="/doctors" variant="outline">Browse doctors</Button>
      </div>
    </section>
  );
}
