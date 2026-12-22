import { ArrowRight, CalendarCheck2, CheckCircle2, ShieldCheck } from "lucide-react";
import heroImage from "../img/hero-carousel/hero-carousel-3.jpg";
import Button from "./ui/Button";

export default function HeroSlider() {
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="absolute -left-32 top-20 h-72 w-72 rounded-full bg-teal-50 blur-3xl" />
      <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-br from-medical-50/70 to-teal-50/50" />
      <div className="page-shell relative grid items-center gap-12 py-14 lg:min-h-[680px] lg:grid-cols-[1.02fr_0.98fr] lg:py-20">
        <div className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-500/20 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-700">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            Healthcare appointments, made clearer
          </div>
          <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-navy-800 sm:text-5xl lg:text-[3.65rem]">
            Your Health Deserves the <span className="relative whitespace-nowrap text-medical-500">Best Care<svg className="absolute -bottom-2 left-0 w-full text-teal-500/50" viewBox="0 0 260 12" fill="none" aria-hidden="true"><path d="M3 9C66 2 172 2 257 7" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg></span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-muted sm:text-lg">
            Explore medical departments, compare doctor profiles, and request your next appointment through one simple, secure platform.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button to="/doctors" size="lg" variant="primary">
              Find a Doctor <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button to="/departments" size="lg" variant="outline">Explore Departments</Button>
          </div>
          <div className="mt-9 flex flex-col gap-3 text-sm text-navy-700 sm:flex-row sm:flex-wrap sm:gap-x-6">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-teal-500" aria-hidden="true" />Real doctor profiles</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-teal-500" aria-hidden="true" />Simple online booking</span>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="absolute -inset-4 rotate-3 rounded-[2.5rem] border border-teal-500/15 bg-teal-50/60" />
          <div className="relative overflow-hidden rounded-[2rem] bg-navy-800 shadow-lift">
            <img src={heroImage} alt="Medical professionals working together in a clinical setting" className="h-[360px] w-full object-cover object-center sm:h-[440px] lg:h-[500px]" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-900/50 via-transparent to-transparent" />
          </div>
          <div className="absolute -bottom-6 left-4 right-4 flex items-center gap-4 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-lift backdrop-blur sm:-left-6 sm:right-auto sm:min-w-[310px] sm:p-5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-600"><CalendarCheck2 className="h-6 w-6" aria-hidden="true" /></div>
            <div>
              <p className="font-extrabold text-navy-800">Your schedule, organized</p>
              <p className="mt-1 text-xs leading-5 text-muted">Request and review appointments from your dashboard.</p>
            </div>
          </div>
          <div className="absolute -right-3 top-6 hidden items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold text-navy-800 shadow-soft sm:flex lg:-right-5">
            <ShieldCheck className="h-5 w-5 text-teal-500" aria-hidden="true" />Protected patient access
          </div>
        </div>
      </div>
    </section>
  );
}
