import { CalendarCheck2, Check, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./Brand";

export default function AuthLayout({ title, description, children, footer }) {
  return (
    <section className="page-shell py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-soft lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden overflow-hidden bg-navy-800 p-10 text-white lg:flex lg:flex-col">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-500/10" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-medical-500/15" />
          <Brand light className="relative" />
          <div className="relative my-auto py-12">
            <div className="mb-6 inline-flex rounded-2xl bg-white/10 p-3 text-teal-500"><CalendarCheck2 className="h-7 w-7" aria-hidden="true" /></div>
            <h2 className="text-balance text-3xl font-extrabold leading-tight">Your care journey, all in one place.</h2>
            <p className="mt-4 leading-7 text-slate-300">Find the right specialist, request an appointment, and keep track of your bookings with your Medicio account.</p>
            <ul className="mt-8 space-y-4 text-sm text-slate-200">
              {["Browse real doctor and department listings", "Manage your own appointment requests", "Return to your details whenever you need them"].map((item) => (
                <li key={item} className="flex items-start gap-3"><span className="mt-0.5 rounded-full bg-teal-500/20 p-1 text-teal-500"><Check className="h-3 w-3" /></span>{item}</li>
              ))}
            </ul>
          </div>
          <p className="relative flex items-center gap-2 text-xs text-slate-400"><ShieldCheck className="h-4 w-4 text-teal-500" aria-hidden="true" />Your appointment pages require secure sign-in.</p>
        </div>
        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-800">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-muted">{footer}</div>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-muted">Need help getting started? <Link to="/contact" className="rounded font-bold text-medical-600 hover:text-teal-600">Visit our help page</Link></p>
    </section>
  );
}
