import { useContext } from "react";
import { Info, Mail, ShieldCheck, UserRound } from "lucide-react";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import { AuthContext } from "../../context/AuthContext";

export default function PatientProfile({ admin = false }) {
  const { user } = useContext(AuthContext);
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-teal-600">{admin ? "Administration settings" : "Account settings"}</p>
      <h1 className="mt-2 text-3xl font-extrabold text-navy-800">{admin ? "Admin account" : "Profile settings"}</h1>
      <p className="mt-2 text-sm text-muted">Review the account details associated with your authenticated session.</p>
      <Card className="mt-8 overflow-hidden">
        <div className="flex items-center gap-4 bg-navy-800 p-6 text-white sm:p-8"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-teal-500 text-navy-900"><UserRound className="h-8 w-8" /></div><div><h2 className="text-xl font-extrabold">{user?.name || (admin ? "Administrator" : "Medicio patient")}</h2><p className="mt-1 text-sm text-slate-300">{user?.email}</p></div></div>
        <dl className="divide-y divide-slate-100 p-6 sm:p-8">
          {user?.name && <div className="flex flex-col gap-2 pb-5 sm:flex-row sm:justify-between"><dt className="text-sm font-semibold text-muted">Full name</dt><dd className="text-sm font-bold text-navy-800">{user.name}</dd></div>}
          <div className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between"><dt className="flex items-center gap-2 text-sm font-semibold text-muted"><Mail className="h-4 w-4 text-teal-500" />Email address</dt><dd className="break-all text-sm font-bold text-navy-800">{user?.email}</dd></div>
          <div className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between"><dt className="flex items-center gap-2 text-sm font-semibold text-muted"><ShieldCheck className="h-4 w-4 text-teal-500" />Account role</dt><dd><Badge tone={admin ? "blue" : "teal"}>{admin ? "Administrator" : "Patient"}</Badge></dd></div>
          <div className="flex flex-col gap-2 pt-5 sm:flex-row sm:justify-between"><dt className="text-sm font-semibold text-muted">Account reference</dt><dd className="break-all font-mono text-xs text-navy-700">{user?.id}</dd></div>
        </dl>
      </Card>
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-medical-100 bg-medical-50 p-5 text-sm leading-6 text-medical-700"><Info className="mt-0.5 h-5 w-5 shrink-0" /><p>Profile editing and password changes are not currently supported by the account API. No changes can be submitted from this page.</p></div>
    </div>
  );
}
