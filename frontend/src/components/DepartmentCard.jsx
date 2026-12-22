import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Eye,
  HeartPulse,
  ScanLine,
  SmilePlus,
  Stethoscope,
} from "lucide-react";
import { Link } from "react-router-dom";
import Card from "./ui/Card";

function departmentIcon(name = "") {
  const value = name.toLowerCase();
  if (value.includes("cardio") || value.includes("heart")) return HeartPulse;
  if (value.includes("neuro") || value.includes("brain")) return Brain;
  if (value.includes("pediatric") || value.includes("child")) return Baby;
  if (value.includes("dental") || value.includes("tooth")) return SmilePlus;
  if (value.includes("ortho") || value.includes("bone")) return Bone;
  if (value.includes("eye") || value.includes("ophthal")) return Eye;
  if (value.includes("radio") || value.includes("imaging")) return ScanLine;
  if (value.includes("general")) return Activity;
  return Stethoscope;
}

export default function DepartmentCard({ department }) {
  const Icon = departmentIcon(department.name);
  return (
    <Card className="group h-full p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-500/30 hover:shadow-lift">
      <div className="mb-5 inline-flex rounded-2xl bg-teal-50 p-3 text-teal-600 transition group-hover:bg-teal-700 group-hover:text-white">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-xl font-extrabold text-navy-800">{department.name}</h3>
      <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted">
        {department.description || "No department description has been provided yet."}
      </p>
      <Link
        to={`/doctors?specialty=${encodeURIComponent(department.name)}`}
        className="mt-5 inline-flex items-center gap-2 rounded text-sm font-bold text-medical-600 transition hover:gap-3 hover:text-teal-600"
      >
        Find a specialist
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </Card>
  );
}
