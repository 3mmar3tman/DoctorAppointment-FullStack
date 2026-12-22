import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { API_BASE_URL } from "../config/api";

export default function DoctorImage({ doctor, className = "", iconClassName = "h-12 w-12" }) {
  const [failed, setFailed] = useState(false);
  const image = doctor?.image;
  const source = image ? `${API_BASE_URL}/uploads/${encodeURIComponent(image)}` : null;

  useEffect(() => setFailed(false), [source]);

  if (!source || failed) {
    return (
      <div role="img" className={`grid place-items-center bg-navy-50 text-navy-600 ${className}`} aria-label={`${doctor?.name || "Doctor"} profile image unavailable`}>
        <UserRound className={iconClassName} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={source}
      alt={doctor?.name ? `Dr. ${doctor.name}` : "Doctor profile"}
      className={`object-cover ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
