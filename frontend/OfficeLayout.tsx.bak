import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Wallet,
  BookOpen,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronDown,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import logo from "../assets/logo.png";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const mainItems: NavItem[] = [
  {
    to: "/office",
    label: "Dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/office/students",
    label: "Students",
    icon: Users,
  },
  {
    to: "/office/payments",
    label: "Payments",
    icon: Wallet,
  },
  {
    to: "/office/classes",
    label: "Classes",
    icon: BookOpen,
  },
];

export default function OfficeLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  function getPageTitle() {
    if (pathname === "/office" || pathname === "/office/") {
      return "Dashboard";
    }

    if (pathname.startsWith("/office/students")) {
      return "Students";
    }

    if (pathname.startsWith("/office/payments")) {
      return "Payments";
    }

    if (pathname.startsWith("/office/classes")) {
      return "Classes";
    }

    return "Office";
  }

  const title = getPageTitle();
  const initial =
    user?.name?.charAt(0).toUpperCase() ?? "O";

  const sidebar = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white text-slate-900">

      <div className="flex h-[68px] items-center justify-center border-b border-slate-200 px-5">
        <img
          src={logo}
          alt="Nenasala"
          className="h-11 w-auto max-w-full shrink-0 object-contain"
        />
      </div>

      <div className="border-b border-slate-100 px-4 py-3">
        <div className="rounded-xl bg-brand-50 px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-600">
            Portal
          </p>

          <p className="mt-0.5 text-sm font-semibold text-brand-800">
            Office Staff
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">

          {mainItems.map(
            ({ to, label, icon: Icon, end }) => (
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
            )
          )}

        </div>
      </nav>

      <div className="border-t border-slate-200 p-3">

        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700"
        >
          <LogOut size={18} strokeWidth={1.75} />
          Log out
        </button>

      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">

          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />

          <aside className="absolute inset-y-0 left-0 w-72 shadow-xl">
            {sidebar}
          </aside>

        </div>
      )}

      <div className="lg:pl-72">

        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">

          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-8">

            <button
              onClick={() => setOpen((o) => !o)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>

            <h1 className="truncate text-lg font-semibold text-slate-900">
              {title}
            </h1>

            <div className="ml-auto flex items-center gap-2">

              <button
                onClick={() => navigate("/office/notifications")}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <Bell size={19} />
              </button>

              <div className="hidden h-7 w-px bg-slate-200 sm:block" />

              <div className="relative">

                <button
                  onClick={() => setMenuOpen((m) => !m)}
                  className="flex items-center gap-2.5 rounded-lg p-1 transition hover:bg-slate-100 sm:pr-2"
                >

                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                    {initial}
                  </div>

                  <div className="hidden text-left leading-tight sm:block">

                    <p className="text-sm font-medium text-slate-900">
                      {user?.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      Office Staff
                    </p>

                  </div>

                  <ChevronDown
                    size={15}
                    className={`hidden text-slate-400 transition sm:block ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                  />

                </button>

                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setMenuOpen(false)}
                    />

                    <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">

                      <div className="border-b border-slate-100 px-4 py-3">

                        <p className="truncate text-sm font-semibold">
                          {user?.name}
                        </p>

                        <p className="truncate text-xs text-slate-500">
                          @{user?.username}
                        </p>

                      </div>

                      <div className="p-1.5">

                        <button
                          onClick={logout}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                        >
                          <LogOut size={16} />
                          Logout
                        </button>

                      </div>

                    </div>
                  </>
                )}

              </div>

            </div>

          </div>

        </header>

        <main className="p-4 sm:p-8">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

