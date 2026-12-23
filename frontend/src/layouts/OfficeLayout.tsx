import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Wallet,
  BookOpen,
  Bell,
  BellOff,
  CheckCheck,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Search,
  Settings,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../hooks/useAuth";
import logo from "../assets/logo.png";
import { CURRENT_MONTH, setCurrentActor, usePaymentLog, useStudents } from "../data/studentStore";
import { useNotifications } from "../data/notificationStore";
import { paymentSnapshot, timeAgo } from "../data/dashboardStats";
import { setActor } from "../data/activityStore";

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
  {
    to: "/office/settings",
    label: "Settings",
    icon: Settings,
  },
];

/* ------------------------------------------------------------------ */
/* Notifications (sample data only. Real data will come from the API)  */
/* ------------------------------------------------------------------ */

type Tone = "green" | "brand" | "rose" | "violet";

interface Notice {
  id: string;
  icon: LucideIcon;
  tone: Tone;
  text: string;
  time: string;
  read: boolean;
}

const toneClass: Record<Tone, string> = {
  green: "bg-green-50 text-green-700",
  brand: "bg-brand-50 text-brand-700",
  rose: "bg-rose-50 text-rose-700",
  violet: "bg-violet-50 text-violet-700",
};

// Built from the real students, payments and admin messages.
function useOfficeNotices(): Omit<Notice, "read">[] {
  const students = useStudents();
  const log = usePaymentLog();
  const messages = useNotifications();
  const unpaid = paymentSnapshot(students).unpaid.length;
  const list: Omit<Notice, "read">[] = [];
  if (unpaid > 0) {
    list.push({ id: `unpaid-${CURRENT_MONTH}-${unpaid}`, icon: Wallet, tone: "rose", text: `${unpaid} ${unpaid === 1 ? "student has" : "students have"} unpaid fees`, time: CURRENT_MONTH });
  }
  messages
    .filter((m) => m.sender === "OFFICE")
    .slice(0, 3)
    .forEach((m) => list.push({ id: `message-${m.id}`, icon: Bell, tone: "violet", text: `${m.title}: ${m.message}`, time: timeAgo(m.sentAt) }));
  log.slice(0, 5).forEach((e) =>
    list.push({
      id: `payment-${e.id}`,
      icon: Wallet,
      tone: e.action === "VOIDED" ? "rose" : "green",
      text: `${e.action === "VOIDED" ? "Payment voided" : "Payment recorded"} for ${e.studentName} (${e.course}, ${e.month})`,
      time: timeAgo(e.at),
    })
  );
  [...students]
    .sort((a, b) => b.id - a.id)
    .slice(0, 3)
    .forEach((st) => list.push({ id: `student-${st.id}`, icon: UserPlus, tone: "brand", text: `Student added: ${st.name}`, time: st.joined }));
  return list;
}

// Which notices were opened is remembered on this device.
const READ_KEY = "office-read-notices";

function loadRead(): string[] {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export default function OfficeLayout() {
  const { user, logout } = useAuth();

  const [open, setOpen] = useState(false);

  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/office/students?q=${encodeURIComponent(q)}` : "/office/students");
    setOpen(false);
  }
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>(loadRead);
  const notices: Notice[] = useOfficeNotices().map((n) => ({ ...n, read: readIds.includes(n.id) }));

  const unread = notices.filter((n) => !n.read).length;

  useEffect(() => {
    setCurrentActor(user?.name ? `${user.name} (Office)` : "Office");
    setActor(user?.name ?? "Office", "OFFICE");
  }, [user?.name]);

  function saveRead(ids: string[]) {
    const next = [...new Set([...readIds, ...ids])].slice(-200);
    setReadIds(next);
    localStorage.setItem(READ_KEY, JSON.stringify(next));
  }

  function markRead(id: string) {
    saveRead([id]);
  }

  function markAllRead() {
    saveRead(notices.map((n) => n.id));
  }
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

            <form onSubmit={onSearch} role="search" className="relative min-w-0 flex-1 sm:max-w-md">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students by name or reg. no"
                aria-label="Search students"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
              />
            </form>

            <div className="ml-auto flex items-center gap-2">

              {/* Notifications dropdown */}
              <div className="relative">

                <button
                  onClick={() => {
                    setBellOpen((b) => !b);
                    setMenuOpen(false);
                  }}
                  className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Notifications"
                  aria-expanded={bellOpen}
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
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setBellOpen(false)}
                    />

                    <div className="fixed left-3 right-3 top-[76px] z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96">

                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <p className="text-sm font-semibold text-slate-900">
                          Notifications
                          {unread > 0 && (
                            <span className="ml-2 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                              {unread} new
                            </span>
                          )}
                        </p>

                        {unread > 0 && (
                          <button
                            onClick={markAllRead}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
                          >
                            <CheckCheck size={14} />
                            Mark all as read
                          </button>
                        )}
                      </div>

                      {notices.length === 0 ? (
                        <div className="flex flex-col items-center px-6 py-10 text-center">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <BellOff size={20} />
                          </div>
                          <p className="mt-3 text-sm font-medium text-slate-700">
                            No notifications
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            You&apos;re all caught up.
                          </p>
                        </div>
                      ) : (
                        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                          {notices.map(({ id, icon: Icon, tone, text, time, read }) => (
                            <li key={id}>
                              <button
                                onClick={() => markRead(id)}
                                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                                  read ? "" : "bg-brand-50/40"
                                }`}
                              >
                                <div
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClass[tone]}`}
                                >
                                  <Icon size={17} />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-sm ${
                                      read ? "text-slate-600" : "font-medium text-slate-900"
                                    }`}
                                  >
                                    {text}
                                  </p>
                                  <p className="mt-0.5 text-xs text-slate-400">{time}</p>
                                </div>

                                {!read && (
                                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                                )}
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
                  onClick={() => {
                    setMenuOpen((m) => !m);
                    setBellOpen(false);
                  }}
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




