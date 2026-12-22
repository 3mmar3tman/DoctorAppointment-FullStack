import { ArrowRight, CalendarDays } from "lucide-react";
import Button from "./ui/Button";

export default function CallToAction() {
  return (
    <section className="bg-canvas py-16 sm:py-20">
      <div className="page-shell">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-medical-600 to-navy-800 px-6 py-12 text-center shadow-lift sm:px-12 sm:py-16">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[40px] border-white/5" />
          <div className="absolute -bottom-28 -left-16 h-64 w-64 rounded-full border-[40px] border-teal-500/10" />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-teal-500"><CalendarDays className="h-7 w-7" aria-hidden="true" /></div>
            <h2 className="text-balance text-3xl font-extrabold text-white sm:text-4xl">Ready to plan your next visit?</h2>
            <p className="mt-4 leading-7 text-slate-200">Find a doctor whose specialty matches your needs and send your appointment request online.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button to="/doctors" variant="white" size="lg">Find your doctor <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
              <Button to="/register" size="lg" className="border border-white/30 bg-transparent shadow-none hover:bg-white/10">Create an account</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
