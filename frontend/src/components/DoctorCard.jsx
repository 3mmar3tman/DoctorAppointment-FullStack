import { ArrowUpRight, Award, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import DoctorImage from "./DoctorImage";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";

export default function DoctorCard({ doctor }) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative bg-gradient-to-br from-navy-50 to-teal-50 px-6 pt-6">
        <Badge className="absolute left-5 top-5 z-10 bg-white/90">{doctor.specialty || "Medical specialist"}</Badge>
        <DoctorImage
          doctor={doctor}
          className="mx-auto h-56 w-full rounded-t-2xl object-top"
          iconClassName="h-20 w-20"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <Link to={`/doctor/${doctor._id}`} className="group/title inline-flex items-center gap-1.5 self-start rounded">
          <h3 className="text-xl font-extrabold text-navy-800 transition group-hover/title:text-teal-600">
            Dr. {doctor.name}
          </h3>
          <ArrowUpRight className="h-4 w-4 text-teal-500 opacity-0 transition group-hover/title:opacity-100" aria-hidden="true" />
        </Link>
        {doctor.experienceYears !== undefined && doctor.experienceYears !== null && (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Award className="h-4 w-4 text-gold" aria-hidden="true" />
            {doctor.experienceYears} {Number(doctor.experienceYears) === 1 ? "year" : "years"} of experience
          </p>
        )}
        {doctor.description && (
          <p className="mt-4 line-clamp-2 text-sm leading-6 text-muted">{doctor.description}</p>
        )}
        <div className="mt-auto flex flex-col gap-2 pt-6 sm:flex-row">
          <Button to={`/doctor/${doctor._id}`} variant="outline" size="sm" className="flex-1">
            View profile
          </Button>
          <Button to={`/add-appointment?doctor=${doctor._id}`} variant="primary" size="sm" className="flex-1">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Book
          </Button>
        </div>
      </div>
    </Card>
  );
}
