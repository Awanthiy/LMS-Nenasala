import { useEffect, useState, type FormEvent } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserRound,
  BookOpen,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  KeyRound,
  ChevronDown,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const mainItems: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/students", label: "Students", icon: Users },
  { to: "/admin/teachers", label: "Teachers", icon: UserRound },
  { to: "/admin/courses", label: "Courses", icon: BookOpen },
  { to: "/admin/payments", label: "Payments", icon: Wallet },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
];

const systemItems: NavItem[] = [{ to: "/admin/settings", label: "Settings", icon: Settings }];

const allItems = [...mainItems, ...systemItems];

function getPageTitle(pathname: string) {
  if (pathname === "/admin" || pathname === "/admin/") return "Dashboard";
  const match = allItems.find((n) => n.to !== "/admin" && pathname.startsWith(n.to));
  return match?.label ?? "Admin";
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const title = getPageTitle(pathname);
  const initial = user?.name?.charAt(0).toUpperCase();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearchOpen(false);
    navigate(`/admin/students?q=${encodeURIComponent(q)}`);
  }

  function renderLink({ to, label, icon: Icon, end }: NavItem) {
    return (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={() => setOpen(false)}
        className={({ isActive }) =>
          `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
            isActive
              ? "bg-white text-brand-700 shadow-sm"
              : "text-white hover:bg-white/20"
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-600" />
            )}
            <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
            {label}
          </>
        )}
      </NavLink>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-gradient-to-b from-brand-500 to-brand-600 text-white">
      <div className="flex h-[68px] items-center gap-3 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/25">
          <GraduationCap size={20} />
        </div>
        <div className="leading-tight">
          <p className="text-[15px] font-semibold">Nenasala</p>
          <p className="text-[11px] text-white/85">Learning Portal</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4 pt-3">
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/80">
            Menu
          </p>
          <div className="space-y-0.5">{mainItems.map(renderLink)}</div>
        </div>
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/80">
            System
          </p>
          <div className="space-y-0.5">{systemItems.map(renderLink)}</div>
        </div>
      </nav>

      <div className="border-t border-white/25 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/20 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/25 text-sm font-semibold">
            {initial}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-white/85">Administrator</p>
          </div>
          <button
            onClick={logout}
            className="rounded-lg p-2 text-white transition hover:bg-white/20"
            aria-label="Logout"
            title="Logout"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </div>
  );

  const searchBox = (
    <form onSubmit={handleSearch} role="search" className="relative w-full">
      <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search students..."
        aria-label="Search students"
        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
      />
    </form>
  );

  return (
    <div className="min-h-screen bg-slate-50">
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

            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-lg font-semibold text-slate-900">{title}</h1>
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <div className="hidden w-72 xl:block">{searchBox}</div>

              <button
                onClick={() => setSearchOpen((s) => !s)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 xl:hidden"
                aria-label="Search"
              >
                <Search size={19} />
              </button>

              <button
                className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Notifications"
                title="Notifications" onClick={() => navigate("/admin/notifications")}
              >
                <Bell size={19} />
              </button>

              <div className="hidden h-7 w-px bg-slate-200 sm:block" />

              <div className="relative">
                <button
                  onClick={() => setMenuOpen((m) => !m)}
                  className="flex items-center gap-2.5 rounded-lg p-1 transition hover:bg-slate-100 sm:pr-2"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                    {initial}
                  </div>
                  <div className="hidden text-left leading-tight sm:block">
                    <p className="text-sm font-medium text-slate-900">{user?.name}</p>
                    <p className="text-xs text-slate-500">{user?.username}</p>
                  </div>
                  <ChevronDown
                    size={15}
                    className={`hidden text-slate-400 transition sm:block ${menuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div
                      role="menu"
                      className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
                    >
                      <div className="border-b border-slate-100 px-4 py-3">
                        <p className="truncate text-sm font-semibold">{user?.name}</p>
                        <p className="truncate text-xs text-slate-500">@{user?.username}</p>
                      </div>
                      <div className="p-1.5">
                        <Link
                          to="/admin/settings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <KeyRound size={16} className="text-slate-400" /> Change my password
                        </Link>
                        <button
                          onClick={logout}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                        >
                          <LogOut size={16} /> Logout
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {searchOpen && (
            <div className="border-t border-slate-100 px-4 py-3 xl:hidden">{searchBox}</div>
          )}
        </header>

        <main className="p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}




