import { NavLink, Outlet } from "react-router-dom";
import {
  Home,
  BookOpen,
  UserRound,
  Bell,
  LogOut,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useSettings } from "../data/settingsStore";
import { useStudents } from "../data/studentStore";
import { useNotifications } from "../data/notificationStore";
import { usePortal, visibleMessages } from "../data/portalStore";

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const items: Item[] = [
  { to: "/student", label: "Home", icon: Home, end: true },
  { to: "/student/classes", label: "Subjects", icon: BookOpen },
  { to: "/student/messages", label: "Messages", icon: Bell },
  { to: "/student/profile", label: "Profile", icon: UserRound },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const students = useStudents();
  const settings = useSettings();
  const messages = useNotifications();
  const portal = usePortal();

  const student = students.find((s) => s.id === user?.studentId);

  if (!student || student.status !== "ACTIVE") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">
            {student ? "Your account is inactive" : "We could not find your account"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {student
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

  const readIds = portal.read[student.id] ?? [];
  const unread = visibleMessages(student, messages).filter((m) => !readIds.includes(m.id)).length;

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-none items-center gap-3 px-4 sm:px-8">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
            <GraduationCap size={20} />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-semibold">{settings.name}</p>
            <p className="text-xs text-slate-500">Learning Portal</p>
          </div>

          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative ${label === "Messages" ? "hidden" : "flex"} items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                  }`
                }
              >
                <Icon size={17} />
                {label}
                {label === "Home" && unread > 0 && (
                  <span className="ml-0.5 rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white">
                    {unread}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm font-medium sm:block">{student.name}</span>
            <button
              onClick={logout}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-none px-4 pb-28 pt-5 sm:px-8 md:pb-10">
        <Outlet context={{ student }} />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Main"
      >
        <ul className="grid grid-cols-4">
          {items.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                    isActive ? "text-brand-700" : "text-slate-500"
                  }`
                }
              >
                <span className="relative">
                  <Icon size={22} />
                  {label === "Messages" && unread > 0 && (
                    <span className="absolute -right-2.5 -top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-4 text-white ring-2 ring-white">{unread}</span>
                  )}
                </span>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}





