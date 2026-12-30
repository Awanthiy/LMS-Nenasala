import { useEffect, useState, type FormEvent } from "react";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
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
  UserCog,
  History,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import logo from "../assets/logo.png";
import { setCurrentActor } from "../data/studentStore";
import { activityStore, setActor, useActivity } from "../data/activityStore";
import { timeAgo } from "../data/dashboardStats";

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
  { to: "/admin/payments", label: "Payments", icon: Wallet, end: true },
  { to: "/admin/payments/log", label: "Payment log", icon: History },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/website", label: "Website", icon: Globe },
];

const systemItems: NavItem[] = [
  { to: "/admin/users", label: "Staff accounts", icon: UserCog },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();


  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const activity = useActivity();
  const unread = activity.filter((a) => !a.read).length;
  const [bellOpen, setBellOpen] = useState(false);


  const initial = user?.name?.charAt(0).toUpperCase();

  useEffect(() => {
    setCurrentActor(user?.name ? `${user.name} (Admin)` : "Admin");
    setActor(user?.name ?? "Admin", "ADMIN");
  }, [user?.name]);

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
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white text-slate-900">
      <div className="flex h-[68px] items-center justify-center border-b border-slate-200 px-5">
        <img src={logo} alt="Nenasala" className="h-11 w-auto max-w-full shrink-0 object-contain" />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">{mainItems.map(renderLink)}</div>
        <div className="my-4 border-t border-slate-200" />
        <div className="space-y-1">{systemItems.map(renderLink)}</div>
      </nav>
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

            <div className="hidden w-96 xl:block">{searchBox}</div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setSearchOpen((s) => !s)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 xl:hidden"
                aria-label="Search"
              >
                <Search size={19} />
              </button>

              <div className="relative">
              <button
                onClick={() => setBellOpen((o) => !o)}
                aria-expanded={bellOpen}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label={unread > 0 ? unread + " new notifications" : "Notifications"}
                title="Notifications"
              >
                <Bell size={19} />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white">
                    {unread}
                  </span>
                )}
              </button>
                {bellOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setBellOpen(false)} />
                    <div className="fixed left-3 right-3 top-[76px] z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <p className="text-sm font-semibold text-slate-900">Notifications</p>
                        {unread > 0 && (
                          <button onClick={() => activityStore.markAllRead()} className="text-xs font-semibold text-brand-700 hover:underline">
                            Mark all as read
                          </button>
                        )}
                      </div>
                      {activity.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-slate-500">No notifications yet.</p>
                      ) : (
                        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                          {activity.slice(0, 15).map((a) => (
                            <li key={a.id}>
                              <button
                                onClick={() => {
                                  activityStore.markRead(a.id);
                                  setBellOpen(false);
                                  if (a.link) navigate(a.link);
                                }}
                                className={`block w-full px-4 py-3 text-left hover:bg-slate-50 ${a.read ? "" : "bg-brand-50/40"}`}
                              >
                                <p className={`text-sm ${a.read ? "text-slate-600" : "font-medium text-slate-900"}`}>{a.text}</p>
                                <p className="mt-0.5 text-xs text-slate-400">
                                  {a.by} · {timeAgo(a.at)}
                                </p>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </div>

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







