import { CalendarCheck2, CheckCircle2, Compass, HeartHandshake, LockKeyhole, Search } from "lucide-react";
import clinicalImage from "../img/hero-carousel/hero-carousel-2.jpg";
import Button from "./ui/Button";
import PageHeader from "./ui/PageHeader";
import SectionHeading from "./ui/SectionHeading";

const values = [
  { icon: Compass, title: "Clarity first", text: "Consistent profiles and intuitive navigation make it easier to understand your options." },
  { icon: HeartHandshake, title: "Patient-centered", text: "Every step is designed around choosing a doctor and communicating the reason for your visit." },
  { icon: LockKeyhole, title: "Privacy-minded", text: "Personal appointment pages are protected and available only after authentication." },
];

export default function About() {
  return (
    <>
      <PageHeader eyebrow="About Medicio" title="A simpler connection between patients and doctors" description="Medicio is an appointment platform built to help people explore medical specialties, review doctor profiles, and manage their own appointment requests online." />
      <section className="page-shell py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="relative">
            <div className="absolute -inset-3 -rotate-2 rounded-3xl bg-teal-50" />
            <img src={clinicalImage} alt="A clean, modern treatment room" className="relative h-[360px] w-full rounded-3xl object-cover shadow-soft sm:h-[440px]" />
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-teal-600">Our purpose</p>
            <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-navy-800">Less time navigating. More focus on your health.</h2>
            <p className="mt-5 leading-7 text-muted">Finding care should not begin with a confusing process. Medicio brings doctor discovery and appointment requests into one focused experience, so you always know what to do next.</p>
            <ul className="mt-7 space-y-4">
              {["Explore current department and doctor listings", "Review specialty, experience, and profile information", "Request appointments and manage them from a personal dashboard"].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-6 text-navy-700"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-500" aria-hidden="true" />{item}</li>
              ))}
            </ul>
            <Button to="/doctors" className="mt-8">Explore doctors</Button>
          </div>
        </div>
      </section>
      <section className="bg-white py-16">
        <div className="page-shell">
          <SectionHeading eyebrow="What guides us" title="Designed to make care feel more accessible" description="We keep the platform focused on useful information, clear actions, and respect for each patient’s personal space." />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {values.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-2xl bg-canvas p-7"><Icon className="h-7 w-7 text-teal-500" aria-hidden="true" /><h3 className="mt-5 text-xl font-extrabold text-navy-800">{title}</h3><p className="mt-3 text-sm leading-7 text-muted">{text}</p></article>
            ))}
          </div>
        </div>
      </section>
      <section className="page-shell py-16">
        <div className="rounded-3xl border border-navy-100 bg-white p-8 text-center shadow-card sm:p-12">
          <div className="mx-auto flex max-w-3xl flex-col items-center"><Search className="h-8 w-8 text-teal-500" aria-hidden="true" /><h2 className="mt-5 text-3xl font-extrabold text-navy-800">Start with the care you need</h2><p className="mt-4 leading-7 text-muted">Browse by specialty or open the doctor directory to find your next appointment.</p><div className="mt-7 flex flex-col gap-3 sm:flex-row"><Button to="/departments">Explore departments</Button><Button to="/add-appointment" variant="outline"><CalendarCheck2 className="h-4 w-4" />Book an appointment</Button></div></div>
        </div>
      </section>
    </>
  );
}
