import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  UserPlus,
  RefreshCw,
  Eye,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Users,
  UserCheck,
  UserX,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { StatusBadge } from "../../components/StudentParts";
import {
  CURRENT_MONTH,
  courseNames,
  fmtDate,
  studentStore,
  thisMonthSummary,
  useStudents,
} from "../../data/studentStore";

// Sample data only. Set to false once this page is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = true;

const PAGE_SIZE = 10;

type SortKey = "name" | "joined";
type SortDir = "asc" | "desc";

type StudentRow = ReturnType<typeof useStudents>[number];

/* ------------------------------------------------------------------ */
/* Payment info for this month                                         */
/* ------------------------------------------------------------------ */

type PaymentInfo =
  | { kind: "none" }
  | { kind: "paid" }
  | { kind: "unpaid"; count: number; courses: string[] };

function paymentInfo(s: StudentRow): PaymentInfo {
  const sum = thisMonthSummary(s);
  if (s.status !== "ACTIVE" || sum.total === 0) return { kind: "none" };
  if (sum.unpaid === 0) return { kind: "paid" };
  const courses = s.enrollments
    .filter((e) => e.payments.some((p) => p.month === CURRENT_MONTH && p.status === "UNPAID"))
    .map((e) => e.course);
  return { kind: "unpaid", count: sum.unpaid, courses };
}

function PaymentLabel({ info }: { info: PaymentInfo }) {
  if (info.kind === "none") return <span className="text-slate-300">&mdash;</span>;
  if (info.kind === "paid") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Paid
      </span>
    );
  }
  return (
    <span
      title={info.courses.length > 0 ? `${info.courses.join(", ")} unpaid` : "Unpaid"}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
      {info.count} unpaid
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Small UI pieces                                                     */
/* ------------------------------------------------------------------ */

const AVATAR_TONES = [
  "bg-brand-100 text-brand-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-amber-100 text-amber-800",
  "bg-teal-100 text-teal-800",
  "bg-rose-100 text-rose-800",
];

function Avatar({ id, name, size = "md" }: { id: number; name: string; size?: "md" | "lg" }) {
  const tone = AVATAR_TONES[Math.abs(id) % AVATAR_TONES.length];
  const dim = size === "lg" ? "h-11 w-11 text-sm" : "h-9 w-9 text-xs";
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${dim} ${tone}`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  iconTint,
  valueTint = "text-slate-900",
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  iconTint: string;
  valueTint?: string;
}) {
  return (
    <div className="flex items-start justify-between bg-white p-4 sm:p-5">
      <div>
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <p className={`mt-1.5 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${valueTint}`}>
          {value}
        </p>
      </div>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTint}`}>
        <Icon size={18} />
      </div>
    </div>
  );
}

function SelectBox({
  icon: Icon,
  value,
  onChange,
  label,
  children,
}: {
  icon: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  label: string;
  children: ReactNode;
}) {
  const active = value !== "ALL";
  return (
    <div className="relative">
      <Icon
        size={15}
        className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
          active ? "text-brand-600" : "text-slate-400"
        }`}
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`h-10 w-full appearance-none rounded-lg border pl-9 pr-8 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 ${
          active
            ? "border-brand-300 bg-brand-50/60 font-medium text-brand-800"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
        }`}
      >
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function ViewLink({ id, name }: { id: number; name: string }) {
  return (
    <Link
      to={`/admin/students/${id}`}
      aria-label={`View ${name}`}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
    >
      <Eye size={14} />
      View
    </Link>
  );
}

function CourseChips({ names }: { names: string[] }) {
  if (names.length === 0) return <span className="text-xs text-slate-400">No classes</span>;
  const shown = names.slice(0, 2);
  const hidden = names.slice(2);
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((n) => (
        <span
          key={n}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
        >
          {n}
        </span>
      ))}
      {hidden.length > 0 && (
        <span
          title={hidden.join(", ")}
          className="cursor-default rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-500"
        >
          +{hidden.length}
        </span>
      )}
    </div>
  );
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
}) {
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      onClick={onClick}
      aria-label={`Sort by ${label.toLowerCase()}`}
      className={`inline-flex items-center gap-1.5 transition hover:text-slate-900 ${
        active ? "text-slate-900" : ""
      }`}
    >
      {label}
      <Icon size={13} className={active ? "text-brand-600" : "text-slate-400"} />
    </button>
  );
}

function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const list = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AdminStudents() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const students = useStudents();
  const [query, setQuery] = useState(urlQuery);
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  // Go back to the first page whenever the list changes.
  useEffect(() => {
    setPage(1);
  }, [query, courseFilter, statusFilter, paymentFilter, sortKey, sortDir]);

  const hasFilters = query.trim() !== "" || courseFilter !== "ALL" || statusFilter !== "ALL" || paymentFilter !== "ALL";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const matchesQuery = !q || s.name.toLowerCase().includes(q) || s.regNo.toLowerCase().includes(q);
      const matchesCourse = courseFilter === "ALL" || s.enrollments.some((e) => e.course === courseFilter);
      const matchesStatus = statusFilter === "ALL" || s.status === statusFilter;
      const kind = paymentInfo(s).kind;
      const matchesPayment =
        paymentFilter === "ALL" ||
        (paymentFilter === "PAID" && kind === "paid") ||
        (paymentFilter === "UNPAID" && kind === "unpaid");
      return matchesQuery && matchesCourse && matchesStatus && matchesPayment;
    });
  }, [students, query, courseFilter, statusFilter, paymentFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const list = [...filtered];
    list.sort((a, b) => {
      const result =
        sortKey === "name"
          ? a.name.localeCompare(b.name)
          : new Date(a.joined).getTime() - new Date(b.joined).getTime();
      return sortDir === "asc" ? result : -result;
    });
    return list;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);
  const from = sorted.length === 0 ? 0 : start + 1;
  const to = start + pageRows.length;

  const total = students.length;
  const activeCount = students.filter((s) => s.status === "ACTIVE").length;
  const inactiveCount = total - activeCount;
  const unpaidCount = students.filter((s) => s.status === "ACTIVE" && thisMonthSummary(s).unpaid > 0).length;

  function clearFilters() {
    setQuery("");
    setCourseFilter("ALL");
    setStatusFilter("ALL");
    setPaymentFilter("ALL");
  }

  function toggleSort(key: SortKey) {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else {
      setSortKey(null);
      setSortDir("asc");
    }
  }

  function refresh() {
    setRefreshing(true);
    studentStore.reset();
    clearFilters();
    setSortKey(null);
    setSortDir("asc");
    setTimeout(() => setRefreshing(false), 600);
  }

  const openStudent = (id: number) => navigate(`/admin/students/${id}`);

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Students</h1>
            {IS_SAMPLE_DATA && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Manage student accounts, class enrolments and this month&rsquo;s fees.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            onClick={refresh}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 sm:flex-none"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => navigate("/admin/students/new")}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 sm:flex-none"
          >
            <UserPlus size={15} />
            Add student
          </button>
        </div>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        <Stat label="Total students" value={total} icon={Users} iconTint="bg-slate-100 text-slate-600" />
        <Stat label="Active" value={activeCount} icon={UserCheck} iconTint="bg-emerald-50 text-emerald-600" />
        <Stat label="Inactive" value={inactiveCount} icon={UserX} iconTint="bg-slate-100 text-slate-500" />
        <Stat
          label="Unpaid this month"
          value={unpaidCount}
          icon={Wallet}
          iconTint="bg-rose-50 text-rose-600"
          valueTint={unpaidCount > 0 ? "text-rose-600" : "text-slate-900"}
        />
      </div>

      {/* Table card */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Toolbar */}
        <div className="grid gap-3 border-b border-slate-200 p-3 sm:p-4 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_160px_160px_190px]">
          <div className="relative md:col-span-3 xl:col-span-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or registration number"
              aria-label="Search students"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <SelectBox icon={UserCheck} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </SelectBox>
          <SelectBox icon={Wallet} value={paymentFilter} onChange={setPaymentFilter} label="Filter by payment">
            <option value="ALL">All payments</option>
            <option value="PAID">Paid</option>
            <option value="UNPAID">Unpaid</option>
          </SelectBox>
          <SelectBox icon={BookOpen} value={courseFilter} onChange={setCourseFilter} label="Filter by class">
            <option value="ALL">All classes</option>
            {courseNames.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectBox>
        </div>

        {sorted.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Search size={20} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">No students found</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              {hasFilters
                ? "Nothing matches your search or filters. Try a different name or clear the filters."
                : "Add your first student to get started."}
            </p>
            {hasFilters ? (
              <button
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : (
              <button
                onClick={() => navigate("/admin/students/new")}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
              >
                <UserPlus size={15} />
                Add student
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile list */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {pageRows.map((s) => (
                <li
                  key={s.id}
                  onClick={() => openStudent(s.id)}
                  className="flex cursor-pointer items-start gap-3 px-4 py-4 transition hover:bg-slate-50"
                >
                  <Avatar id={s.id} name={s.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                        <p className="truncate text-xs text-slate-500">{s.regNo}</p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="mt-2.5">
                      <CourseChips names={s.enrollments.map((e) => e.course)} />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <PaymentLabel info={paymentInfo(s)} />
                      <ViewLink id={s.id} name={s.name} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3">
                      <SortHeader
                        label="Student"
                        active={sortKey === "name"}
                        dir={sortDir}
                        onClick={() => toggleSort("name")}
                      />
                    </th>
                    <th className="px-5 py-3">Phone</th>
                    <th className="px-5 py-3">Classes</th>
                    <th className="px-5 py-3">
                      <SortHeader
                        label="Joined"
                        active={sortKey === "joined"}
                        dir={sortDir}
                        onClick={() => toggleSort("joined")}
                      />
                    </th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((s) => (
                    <tr
                      key={s.id}
                      tabIndex={0}
                      onClick={() => openStudent(s.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openStudent(s.id);
                      }}
                      className="cursor-pointer transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar id={s.id} name={s.name} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{s.name}</p>
                            <p className="truncate text-xs text-slate-500">{s.regNo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-slate-600">{s.phone}</td>
                      <td className="px-5 py-3.5">
                        <CourseChips names={s.enrollments.map((e) => e.course)} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{fmtDate(s.joined)}</td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <PaymentLabel info={paymentInfo(s)} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end">
                          <ViewLink id={s.id} name={s.name} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Footer */}
        {sorted.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-500 sm:px-5">
            <p>
              Showing <span className="font-medium text-slate-700">{from}&ndash;{to}</span> of{" "}
              <span className="font-medium text-slate-700">{sorted.length}</span>{" "}
              {sorted.length === 1 ? "student" : "students"}
              {sorted.length !== total ? ` (${total} in total)` : ""}
            </p>

            <div className="flex items-center gap-3">
              {hasFilters && (
                <button onClick={clearFilters} className="font-medium text-brand-700 hover:underline">
                  Clear filters
                </button>
              )}
              {totalPages > 1 && (
                <nav className="flex items-center gap-1" aria-label="Pagination">
                  <button
                    onClick={() => setPage(safePage - 1)}
                    disabled={safePage === 1}
                    aria-label="Previous page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {pageWindow(safePage, totalPages).map((p, i) =>
                    p === "gap" ? (
                      <span key={`gap-${i}`} className="px-1 text-slate-400">
                        &hellip;
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        aria-current={p === safePage ? "page" : undefined}
                        className={`h-8 min-w-8 rounded-lg px-2 text-sm font-medium transition ${
                          p === safePage
                            ? "bg-brand-600 text-white shadow-sm"
                            : "text-slate-600 hover:bg-white hover:shadow-sm"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() => setPage(safePage + 1)}
                    disabled={safePage === totalPages}
                    aria-label="Next page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={15} />
                  </button>
                </nav>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}