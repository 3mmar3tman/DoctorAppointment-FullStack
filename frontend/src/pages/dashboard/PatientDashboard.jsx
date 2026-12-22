import { CalendarDays, LayoutDashboard, UserRound } from "lucide-react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";

const navItems = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/appointments", label: "My Appointments", icon: CalendarDays },
  { to: "/dashboard/profile", label: "Profile Settings", icon: UserRound },
];

export default function PatientDashboard() {
  return <DashboardLayout title="Patient dashboard" navItems={navItems} />;
}
