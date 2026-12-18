import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Bell,
  UserRound,
  LogOut,
  Menu,
  X,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useSettings } from "../data/settingsStore";
import { useTeachers } from "../data/teacherStore";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const items: NavItem[] = [
  { to: "/teacher", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/teacher/subjects", label: "My subjects", icon: BookOpen },
  { to: "/teacher/assignments", label: "Assignments", icon: ClipboardCheck },
  { to: "/teacher/messages", label: "Messages", icon: Bell },
  { to: "/teacher/profile", label: "Profile", icon: UserRound },
];

function pageTitle(pathname: string) {
  if (pathname === "/teacher" || pathname === "/teacher/") return "Dashboard";
  if (pathname.startsWith("/teacher/subjects/") && pathname.includes("/lessons/")) return "Lesson editor";
  if (pathname.startsWith("/teacher/subjects/")) return "Subject";
  const match = items.find((n) => n.to !== "/teacher" && pathname.startsWith(n.to));
  return match?.label ?? "Teacher";
}

export default function TeacherLayout() {
  const { user, logout } = useAuth();
  const teachers = useTeachers();
  const settings = useSettings();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const teacher = teachers.find((t) => t.id === user?.teacherId);

  if (!teacher || teacher.status !== "ACTIVE") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">
            {teacher ? "Your account is inactive" : "We could not find your account"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {teacher
              ? "Please contact the Nenasala office."
              : "Please log out and log in again. If this keeps happening, contact the Nenasala office."}
          </p>
          <button
            onClick={logout}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <LogOut size={16} />
            Log out
          </button>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex h-[68px] items-center gap-3 border-b border-slate-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
          <GraduationCap size={20} strokeWidth={1.75} />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-semibold">{settings.name}</p>
          <p className="text-xs text-slate-500">Teacher portal</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-brand-50 font-semibold text-brand-700"
                  : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`
            }
          >
            <Icon size={18} strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-slate-200 px-4 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
          {teacher.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium">{teacher.name}</p>
          <p className="text-xs text-slate-500">Teacher</p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={18} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50">
      <aside className="fixed inset-y-0 left-0 hidden w-72 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-8">
            <button
              onClick={() => setOpen((o) => !o)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h1 className="truncate text-lg font-semibold">{pageTitle(pathname)}</h1>
          </div>
        </header>

        <main className="p-4 sm:p-8">
          <Outlet context={{ teacher }} />
        </main>
      </div>
    </div>
  );
}
