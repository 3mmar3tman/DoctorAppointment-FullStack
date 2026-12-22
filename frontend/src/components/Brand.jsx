import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

export default function Brand({ light = false, to = "/", className = "" }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded-lg ${className}`} aria-label="Medicio home">
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${light ? "bg-teal-700 text-white" : "bg-navy-800 text-white"}`}>
        <Plus className="h-6 w-6 stroke-[3]" aria-hidden="true" />
      </span>
      <span className="leading-none">
        <span className={`block text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-navy-800"}`}>
          Medicio
        </span>
        <span className={`mt-1 block text-[9px] font-bold uppercase tracking-[0.18em] ${light ? "text-navy-100" : "text-teal-600"}`}>
          Care, connected
        </span>
      </span>
    </Link>
  );
}
