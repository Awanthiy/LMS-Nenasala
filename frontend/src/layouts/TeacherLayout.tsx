import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Home, BookOpen, ClipboardCheck, Users, Bell, LogOut, type LucideIcon } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { api } from "../api/client";
import logo from "../assets/logo.png";
import { ProfileMenu } from "../components/ProfileMenu";
import { toMarkCount, useAssignments } from "../data/assignmentStore";
import type { Teacher } from "../data/teacherStore";

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface ApiTeacher {
  id: number;
  phone: string;
  user: {
    name: string;
    username: string;
    status: "ACTIVE" | "INACTIVE";
    createdAt: string;
  };
  photo?: string | null;
  courses: { id: number; name: string }[];
}

const items: Item[] = [
  { to: "/teacher", label: "Home", icon: Home, end: true },
  { to: "/teacher/subjects", label: "Lessons", icon: BookOpen },
  { to: "/teacher/assignments", label: "Assignments", icon: ClipboardCheck },
  { to: "/teacher/students", label: "Students", icon: Users },
  { to: "/teacher/messages", label: "Messages", icon: Bell },
];

export default function TeacherLayout() {
  const { user, logout } = useAuth();
  const assignments = useAssignments();
  const { pathname } = useLocation();

  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTeacher() {
      try {
        setLoading(true);
        setError("");

        const data = await api<ApiTeacher>("/me/teacher");

        const result: Teacher = {
          id: data.id,
          name: data.user.name,
          regNo: data.user.username,
          phone: data.phone,
          status: data.user.status,
          joined: data.user.createdAt.slice(0, 10),
          lastLogin: null,
          notes: "",
          photo: data.photo ?? undefined,
          classes: data.courses.map((course) => course.name),
        };

        if (active) setTeacher(result);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load teacher profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (user?.role === "TEACHER") {
      void loadTeacher();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [user?.id, user?.role]);

  if (loading) {
    return <p className="p-10 text-center text-sm text-slate-500">Loading teacher account...</p>;
  }

  if (error || !teacher || teacher.status !== "ACTIVE") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">
            {error ? "Could not load your account" : teacher ? "Your account is inactive" : "We could not find your account"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || (teacher
              ? "Please contact the Nenasala office."
              : "Please log out and log in again. If this keeps happening, contact the Nenasala office.")}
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

  const toMark = toMarkCount(assignments, teacher.classes);

  function isActiveTab(item: Item, routerActive: boolean) {
    if (item.to === "/teacher") return pathname === "/teacher";
    return routerActive;
  }

  function badgeFor(label: string) {
    return label === "Assignments" ? toMark : 0;
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-20 max-w-none items-center gap-3 px-4 sm:px-8">
          <img src={logo} alt="Nenasala" className="h-12 w-auto shrink-0 object-contain" />

          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
            {items.map((item) => {
              const { to, label, icon: Icon, end } = item;
              const badge = badgeFor(label);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActiveTab(item, isActive) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                    }`
                  }
                >
                  <Icon size={17} />
                  {label}
                  {badge > 0 && (
                    <span className="ml-0.5 rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white">
                      {badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center">
            <ProfileMenu
              name={teacher.name}
              subtitle={teacher.regNo}
              profilePath="/teacher/profile"
              onLogout={logout}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-none px-4 pb-28 pt-5 sm:px-8 md:pb-10">
        <Outlet context={{ teacher }} />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Main"
      >
        <ul className="grid grid-cols-5">
          {items.map((item) => {
            const { to, label, icon: Icon, end } = item;
            const badge = badgeFor(label);
            return (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                      isActiveTab(item, isActive) ? "text-brand-700" : "text-slate-500"
                    }`
                  }
                >
                  <span className="relative">
                    <Icon size={22} />
                    {badge > 0 && (
                      <span className="absolute -right-2.5 -top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-4 text-white ring-2 ring-white">
                        {badge}
                      </span>
                    )}
                  </span>
                  {label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
