const tones = {
  teal: "bg-teal-50 text-teal-700 ring-teal-500/20",
  blue: "bg-medical-50 text-medical-700 ring-medical-500/20",
  navy: "bg-navy-50 text-navy-700 ring-navy-500/20",
  gray: "bg-slate-100 text-slate-600 ring-slate-500/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-500/20",
  red: "bg-red-50 text-red-700 ring-red-500/20",
};

export default function Badge({ children, tone = "teal", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
