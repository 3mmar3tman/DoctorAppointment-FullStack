import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, CalendarCheck, ShieldCheck } from "lucide-react";
import Brand from "./Brand";

const exploreLinks = [
  ["Find a doctor", "/doctors"],
  ["Medical departments", "/departments"],
  ["About Medicio", "/about"],
  ["Help & contact", "/contact"],
];

const accountLinks = [
  ["Book an appointment", "/add-appointment"],
  ["My appointments", "/my-appointments"],
  ["Patient dashboard", "/dashboard"],
  ["Create an account", "/register"],
];

export default function Footer() {
  const location = useLocation();
  return (
    <footer className="bg-navy-900 text-navy-100">
      <div className="page-shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.25fr] lg:gap-12 lg:py-16">
        <div>
          <Brand light />
          <p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">
            A clearer way to explore medical specialties, choose a doctor, and manage your appointment requests in one secure place.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h2>
          <ul className="mt-5 space-y-3">
            {exploreLinks.map(([label, to]) => (
              <li key={to}><Link className="rounded text-sm text-slate-300 transition hover:text-teal-500" to={to}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Your care</h2>
          <ul className="mt-5 space-y-3">
            {accountLinks.map(([label, to]) => (
              <li key={to}><Link className="rounded text-sm text-slate-300 transition hover:text-teal-500" to={to} state={to === "/register" ? location.state : undefined}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Designed around you</h2>
          <div className="mt-5 space-y-4 text-sm text-slate-300">
            <p className="flex gap-3"><CalendarCheck className="h-5 w-5 shrink-0 text-teal-500" aria-hidden="true" />Simple booking and a clear appointment history.</p>
            <p className="flex gap-3"><ShieldCheck className="h-5 w-5 shrink-0 text-teal-500" aria-hidden="true" />Protected account access for your personal appointments.</p>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded font-bold text-white hover:text-teal-500">
              Get booking guidance <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-shell flex flex-col gap-3 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Medicio. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded font-semibold text-slate-300 transition hover:text-teal-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Portal
            </Link>
            <span className="hidden h-1 w-1 rounded-full bg-slate-600 sm:block" aria-hidden="true" />
            <p>Thoughtful healthcare navigation, made simple.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
