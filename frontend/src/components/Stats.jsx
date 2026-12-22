import { Building2, UsersRound } from "lucide-react";

export default function Stats({ doctorCount, departmentCount, loading }) {
  const stats = [
    { label: "Doctors you can explore", value: doctorCount, icon: UsersRound },
    { label: "Medical departments listed", value: departmentCount, icon: Building2 },
  ];

  return (
    <section className="border-y border-navy-100 bg-canvas" aria-label="Platform directory overview">
      <div className="page-shell grid gap-4 py-8 sm:grid-cols-2">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl bg-white px-6 py-5 shadow-sm">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy-50 text-medical-600"><Icon className="h-6 w-6" aria-hidden="true" /></span>
            <div>
              <p className="text-2xl font-extrabold text-navy-800">{loading ? "—" : value}</p>
              <p className="mt-0.5 text-sm text-muted">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
