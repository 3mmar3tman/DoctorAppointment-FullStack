import { useContext, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ExternalLink, LogOut, Menu, X } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import Brand from "../Brand";

export default function DashboardLayout({ title, navItems }) {
  const { user, logout } = useContext(AuthContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = drawerRef.current.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (!drawerRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navigation = (
    <>
      <div className="flex h-20 items-center border-b border-white/10 px-6"><Brand light to={user?.role === "admin" ? "/admin" : "/dashboard"} /></div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6">
        <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">Workspace</p>
        <nav className="mt-4 space-y-1" aria-label={`${title} navigation`}>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${isActive ? "bg-teal-500 text-navy-900 shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto pt-8">
          <div className="rounded-2xl bg-white/[0.06] p-4"><p className="text-xs text-slate-400">Signed in as</p><p className="mt-1 truncate text-sm font-bold text-white" title={user?.email}>{user?.email}</p><p className="mt-1 text-xs capitalize text-teal-500">{user?.role === "admin" ? "Administrator" : "Patient account"}</p></div>
          <NavLink to="/" className="mt-3 flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white"><ExternalLink className="h-5 w-5" />View website</NavLink>
          <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold text-slate-300 hover:bg-red-500/10 hover:text-red-300"><LogOut className="h-5 w-5" />Sign out</button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#dashboard-content" className="fixed left-4 top-3 z-[90] -translate-y-20 rounded bg-white px-4 py-2 text-navy-800 focus:translate-y-0">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col bg-navy-900 lg:flex">{navigation}</aside>
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-navy-100 bg-white px-4 lg:hidden">
        <Brand to={user?.role === "admin" ? "/admin" : "/dashboard"} />
        <button type="button" onClick={() => setMenuOpen(true)} className="rounded-xl border border-navy-100 p-2 text-navy-800" aria-label="Open dashboard navigation" aria-expanded={menuOpen} aria-controls="dashboard-sidebar"><Menu className="h-6 w-6" /></button>
      </div>
      {menuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button type="button" tabIndex={-1} className="absolute inset-0 bg-navy-900/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} aria-label="Close dashboard navigation overlay" />
          <aside ref={drawerRef} id="dashboard-sidebar" role="dialog" aria-modal="true" aria-label="Dashboard navigation" className="relative flex h-full w-[min(85vw,300px)] flex-col bg-navy-900 shadow-2xl">
            <button ref={closeButtonRef} type="button" onClick={() => setMenuOpen(false)} className="absolute right-3 top-4 z-10 rounded-lg p-2 text-white hover:bg-white/10" aria-label="Close dashboard navigation"><X className="h-5 w-5" /></button>
            {navigation}
          </aside>
        </div>
      )}
      <div className="lg:pl-72">
        <header className="hidden h-20 items-center justify-between border-b border-navy-100 bg-white px-8 lg:flex">
          <div><p className="text-xs font-semibold text-muted">Medicio workspace</p><p className="mt-0.5 font-extrabold text-navy-800">{title}</p></div>
          <p className="text-sm text-muted">Welcome back{user?.name ? `, ${user.name}` : ""}</p>
        </header>
        <main id="dashboard-content" className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
