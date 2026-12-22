import { CalendarDays, ClipboardList, Stethoscope } from "lucide-react";
import { normalizeAppointmentStatus } from "../../utils/appointmentStatus";
import { formatAppointmentDate } from "../../utils/dates";
import DoctorImage from "../DoctorImage";
import AppointmentStatus from "./AppointmentStatus";

export default function AppointmentDetails({ appointment }) {
  const doctor = appointment?.doctor;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-2xl bg-navy-50 p-4">
        <DoctorImage doctor={doctor} className="h-20 w-20 shrink-0 rounded-xl object-top" iconClassName="h-8 w-8" />
        <div><p className="text-lg font-extrabold text-navy-800">{doctor ? `Dr. ${doctor.name}` : "Doctor profile unavailable"}</p><p className="mt-1 text-sm text-muted">{doctor?.specialty || "Specialty information unavailable"}</p></div>
      </div>
      <dl className="space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4"><dt className="flex items-center gap-2 text-sm font-semibold text-muted"><CalendarDays className="h-4 w-4 text-teal-500" />Preferred date</dt><dd className="text-right text-sm font-bold text-navy-800">{formatAppointmentDate(appointment?.date)}</dd></div>
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4"><dt className="text-sm font-semibold text-muted">Appointment status</dt><dd><AppointmentStatus status={normalizeAppointmentStatus(appointment?.status)} /></dd></div>
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4"><dt className="text-sm font-semibold text-muted">Schedule</dt><dd><AppointmentStatus date={appointment?.date} /></dd></div>
        {doctor?.experienceYears !== undefined && doctor?.experienceYears !== null && <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4"><dt className="flex items-center gap-2 text-sm font-semibold text-muted"><Stethoscope className="h-4 w-4 text-teal-500" />Experience</dt><dd className="text-sm font-bold text-navy-800">{doctor.experienceYears} years</dd></div>}
        <div><dt className="flex items-center gap-2 text-sm font-semibold text-muted"><ClipboardList className="h-4 w-4 text-teal-500" />Reason for visit</dt><dd className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-canvas p-4 text-sm leading-7 text-ink">{appointment?.reason || "No reason was provided."}</dd></div>
      </dl>
    </div>
  );
}
