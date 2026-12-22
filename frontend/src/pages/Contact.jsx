import { ArrowRight, CalendarDays, CircleHelp, LogIn, Search, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";

const helpTopics = [
  { icon: Search, title: "Finding a doctor", text: "Use the doctor directory to search by name or specialty, or begin with a medical department.", link: "Browse doctors", to: "/doctors" },
  { icon: CalendarDays, title: "Managing appointments", text: "Sign in to your patient dashboard to review appointment details or cancel one of your own requests.", link: "Open my dashboard", to: "/dashboard" },
  { icon: LogIn, title: "Accessing your account", text: "Use your registered email and password to sign in. New patients can create an account in a few steps.", link: "Go to sign in", to: "/login" },
];

const questions = [
  ["How do I request an appointment?", "Choose a doctor, select Book, then sign in and submit your preferred date and reason for the visit."],
  ["Where can I see my appointment details?", "Your patient dashboard lists the appointments associated with your authenticated account. Select any appointment to view its details."],
  ["Can I choose a specific time slot?", "The current booking service accepts a preferred date and visit reason. It does not currently provide time-slot selection."],
  ["Can I edit my profile or password online?", "Account editing and password-change services are not currently available through the platform."],
];

export default function Contact() {
  return (
    <>
      <PageHeader eyebrow="Help & contact" title="How can we help?" description="Find guidance for discovering doctors, requesting appointments, and using your Medicio account." />
      <section className="page-shell py-12 sm:py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {helpTopics.map(({ icon: Icon, title, text, link, to }) => (
            <Card key={title} className="p-7"><div className="inline-flex rounded-2xl bg-teal-50 p-3 text-teal-600"><Icon className="h-6 w-6" aria-hidden="true" /></div><h2 className="mt-5 text-xl font-extrabold text-navy-800">{title}</h2><p className="mt-3 text-sm leading-7 text-muted">{text}</p><Link to={to} className="mt-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 hover:text-teal-600">{link}<ArrowRight className="h-4 w-4" /></Link></Card>
          ))}
        </div>
        <div className="mx-auto mt-16 max-w-4xl">
          <div className="text-center"><CircleHelp className="mx-auto h-8 w-8 text-teal-500" aria-hidden="true" /><h2 className="mt-4 text-3xl font-extrabold text-navy-800">Common questions</h2><p className="mt-3 text-muted">Straightforward answers about the features available today.</p></div>
          <div className="mt-8 space-y-3">
            {questions.map(([question, answer]) => (
              <details key={question} className="group rounded-2xl border border-navy-100 bg-white px-6 py-5 open:shadow-card"><summary className="cursor-pointer list-none rounded font-bold text-navy-800 marker:hidden">{question}<span className="float-right text-teal-600 transition group-open:rotate-45">+</span></summary><p className="mt-4 text-sm leading-7 text-muted">{answer}</p></details>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-5 rounded-2xl bg-navy-800 p-7 text-white sm:flex-row sm:p-8"><div className="flex items-start gap-4"><Stethoscope className="mt-1 h-7 w-7 shrink-0 text-teal-500" aria-hidden="true" /><div><h2 className="font-extrabold">Ready to find a specialist?</h2><p className="mt-1 text-sm text-slate-300">Explore the profiles currently available in the directory.</p></div></div><Button to="/doctors" variant="secondary" className="w-full shrink-0 sm:w-auto">Find a doctor</Button></div>
        <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-6 text-muted">Medicio is not an emergency service. If you are experiencing a medical emergency, contact your local emergency services immediately.</p>
      </section>
    </>
  );
}
