import { useContext, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import Brand from "./Brand";
import Button from "./ui/Button";

const links = [
  { label: "Home", to: "/" },
  { label: "Doctors", to: "/doctors" },
  { label: "Departments", to: "/departments" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

function NavigationLink({ to, children, onClick, mobile = false }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      onClick={onClick}
      className={({ isActive }) =>
        `rounded-lg text-sm font-semibold transition ${
          mobile ? "flex items-center justify-between px-4 py-3" : "px-3 py-2"
        } ${isActive ? "bg-teal-50 text-teal-700" : "text-navy-700 hover:bg-navy-50 hover:text-navy-900"}`
      }
    >
      {children}
      {mobile && <ChevronRight className="h-4 w-4" aria-hidden="true" />}
    </NavLink>
  );
}

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";

  useEffect(() => setMenuOpen(false), [location.pathname]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-navy-100/70 bg-white/95 backdrop-blur-md">
      <nav className="page-shell flex h-20 items-center justify-between gap-4" aria-label="Main navigation">
        <Brand />
        <div className="hidden items-center gap-0.5 lg:flex">
          {links.map((link) => (
            <NavigationLink key={link.to} to={link.to}>{link.label}</NavigationLink>
          ))}
        </div>
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Button to={dashboardPath} variant="soft" size="sm">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                {user.role === "admin" ? "Admin Dashboard" : "Patient Dashboard"}
              </Button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl p-3 text-muted transition hover:bg-red-50 hover:text-red-600"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Button to="/login" state={location.state} variant="ghost" size="sm">Log in</Button>
              <Button to="/register" state={location.state} variant="primary" size="sm">Create account</Button>
            </>
          )}
        </div>
        <button
          type="button"
          className="rounded-xl border border-navy-100 p-2.5 text-navy-800 lg:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>
      {menuOpen && (
        <div id="mobile-navigation" className="max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-navy-100 bg-white px-4 py-4 shadow-soft lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <NavigationLink key={link.to} to={link.to} mobile>{link.label}</NavigationLink>
            ))}
            <div className="my-2 border-t border-slate-100" />
            {user ? (
              <>
                <Link to={dashboardPath} className="flex items-center gap-3 rounded-xl bg-navy-800 px-4 py-3 text-sm font-bold text-white">
                  <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                  {user.role === "admin" ? "Admin Dashboard" : "Patient Dashboard"}
                </Link>
                <button type="button" onClick={handleLogout} className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Button to="/login" state={location.state} variant="outline">Log in</Button>
                <Button to="/register" state={location.state}>Create account</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
