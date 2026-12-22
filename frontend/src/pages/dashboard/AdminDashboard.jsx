import { Building2, CalendarDays, LayoutDashboard, Settings, Stethoscope } from "lucide-react";
import DashboardLayout from "../../components/dashboard/DashboardLayout";

const navItems = [
  { to: "/admin", label: "Dashboard Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/appointments", label: "Manage Appointments", icon: CalendarDays },
  { to: "/admin/doctors", label: "Manage Doctors", icon: Stethoscope },
  { to: "/admin/departments", label: "Manage Departments", icon: Building2 },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminDashboard() {
  return <DashboardLayout title="Administration" navItems={navItems} />;
}
