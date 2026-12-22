import { CalendarCheck2, ClipboardList, Search, ShieldCheck, SlidersHorizontal, UserRoundCheck } from "lucide-react";
import SectionHeading from "./ui/SectionHeading";

const benefits = [
  {
    icon: Search,
    title: "A clearer doctor search",
    description: "Explore actual doctor profiles by name or specialty, with the information you need in one consistent layout.",
  },
  {
    icon: CalendarCheck2,
    title: "Booking without the friction",
    description: "Choose a doctor, select a preferred date, and share the reason for your visit in a few guided steps.",
  },
  {
    icon: ShieldCheck,
    title: "Your appointments stay personal",
    description: "Protected routes and authenticated requests keep your appointment list connected to your own account.",
  },
];

const steps = [
  { icon: SlidersHorizontal, title: "Explore your options", text: "Browse departments or search the doctor directory by name and specialty." },
  { icon: UserRoundCheck, title: "Choose your doctor", text: "Open a doctor’s profile to review their specialty, experience, and description." },
  { icon: ClipboardList, title: "Request your visit", text: "Sign in, choose your preferred date, and submit the reason for your appointment." },
];

export function WhyChooseUs() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="page-shell">
        <SectionHeading eyebrow="A better experience" title="Thoughtful tools for your care journey" description="Medicio focuses on the essentials: helping you find a specialist and stay organized without unnecessary complexity." />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className="relative rounded-2xl border border-navy-100 bg-white p-7">
              <span className="absolute right-6 top-5 text-4xl font-extrabold text-navy-50">0{index + 1}</span>
              <div className="relative inline-flex rounded-2xl bg-navy-800 p-3 text-teal-500"><Icon className="h-6 w-6" aria-hidden="true" /></div>
              <h3 className="relative mt-5 text-xl font-extrabold text-navy-800">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section className="overflow-hidden bg-navy-800 py-16 text-white sm:py-20">
      <div className="page-shell">
        <div className="max-w-2xl">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-teal-300">From search to schedule</p>
          <h2 className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">Booking an appointment is simple</h2>
          <p className="mt-4 leading-7 text-slate-300">Three straightforward steps help you move from finding a doctor to managing your request.</p>
        </div>
        <div className="relative mt-12 grid gap-6 md:grid-cols-3">
          <div className="absolute left-[16%] right-[16%] top-8 hidden border-t border-dashed border-teal-500/40 md:block" />
          {steps.map(({ icon: Icon, title, text }, index) => (
            <article key={title} className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-7 backdrop-blur-sm">
              <div className="relative z-10 flex items-center justify-between">
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-teal-500 text-navy-900"><Icon className="h-7 w-7" aria-hidden="true" /></span>
                <span className="text-sm font-extrabold text-teal-300">STEP {index + 1}</span>
              </div>
              <h3 className="mt-6 text-xl font-extrabold">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
