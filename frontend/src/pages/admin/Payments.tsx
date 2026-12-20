import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Download,
  Check,
  RotateCcw,
  Eye,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Users,
  CalendarDays,
  BookOpen,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  X,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { PayForm } from "../../components/PayForm";
import {
  CURRENT_MONTH,
  MONTHS,
  fmtDate,
  methodLabels,
  money,
  studentStore,
  useStudents,
  type PayMethod,
  type PayStatus,
} from "../../data/studentStore";

// Sample data only. Set to false once this page is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = true;

const PAGE_SIZE = 10;

type SortKey = "name" | "amount";
type SortDir = "asc" | "desc";

interface Row {
  key: string;
  studentId: number;
  studentName: string;
  regNo: string;
  course: string;
  month: string;
  amount: number;
  status: PayStatus;
  date?: string;
  method?: PayMethod;
  reference?: string;
}

type ModalState = null | { kind: "pay"; row: Row } | { kind: "unpay"; row: Row };

const statusOrder: Record<PayStatus, number> = { UNPAID: 0, PAID: 1, UPCOMING: 2 };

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
  note,
  icon: Icon,
  iconTint,
  valueTint = "text-slate-900",
}: {
  label: string;
  value: string | number;
  note?: string;
  icon: LucideIcon;
  iconTint: string;
  valueTint?: string;
}) {
  return (
    <div className="flex items-start justify-between bg-white p-4 sm:p-5">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <p className={`mt-1.5 truncate text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${valueTint}`}>
          {value}
        </p>
        {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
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

function StatusLabel({ status }: { status: PayStatus }) {
  if (status === "PAID") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Paid
      </span>
    );
  }
  if (status === "UNPAID") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Unpaid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
      Not due
    </span>
  );
}

function RowButton({ row, onPay, onUnpay }: { row: Row; onPay: () => void; onUnpay: () => void }) {
  const base =
    "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100";
  if (row.status === "UNPAID") {
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          onPay();
        }}
        className={`${base} hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700`}
      >
        <Check size={14} />
        Mark paid
      </button>
    );
  }
  if (row.status === "PAID") {
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          onUnpay();
        }}
        className={`${base} hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700`}
      >
        <RotateCcw size={14} />
        Mark unpaid
      </button>
    );
  }
  return null;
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
      className={`inline-flex items-center gap-1.5 transition hover:text-slate-900 ${active ? "text-slate-900" : ""}`}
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

function detail(r: Row) {
  if (r.status !== "PAID") return "-";
  const method = r.method ? methodLabels[r.method] : "-";
  return `${fmtDate(r.date)} · ${method}${r.reference ? ` · ${r.reference}` : ""}`;
}

function safeCell(value: string | number) {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv(rows: Row[], label: string) {
  const header = ["Reg. No", "Student", "Class", "Month", "Amount (LKR)", "Status", "Paid date", "Method", "Reference"];
  const lines = rows.map((r) =>
    [
      r.regNo,
      r.studentName,
      r.course,
      r.month,
      r.amount,
      r.status === "UPCOMING" ? "Not due" : r.status === "PAID" ? "Paid" : "Unpaid",
      r.date ?? "",
      r.method ? methodLabels[r.method] : "",
      r.reference ?? "",
    ]
      .map(safeCell)
      .join(",")
  );
  const csv = "\uFEFF" + [header.map(safeCell).join(","), ...lines].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `payments-${label.replace(/\s+/g, "-").toLowerCase()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AdminPayments() {
  const navigate = useNavigate();
  const students = useStudents();

  const [monthFilter, setMonthFilter] = useState(CURRENT_MONTH);
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [query, monthFilter, courseFilter, statusFilter, sortKey, sortDir]);

  const all = useMemo<Row[]>(
    () =>
      students.flatMap((s) =>
        s.status !== "ACTIVE"
          ? []
          : s.enrollments.flatMap((e) =>
              e.payments.map((p) => ({
                key: `${s.id}-${e.course}-${p.month}`,
                studentId: s.id,
                studentName: s.name,
                regNo: s.regNo,
                course: e.course,
                month: p.month,
                amount: p.amount,
                status: p.status,
                date: p.date,
                method: p.method,
                reference: p.reference,
              }))
            )
      ),
    [students]
  );

  const courseOptions = useMemo(() => Array.from(new Set(all.map((r) => r.course))).sort(), [all]);

  const base = all.filter(
    (r) =>
      (monthFilter === "ALL" || r.month === monthFilter) && (courseFilter === "ALL" || r.course === courseFilter)
  );

  const due = base.filter((r) => r.status !== "UPCOMING");
  const expected = due.reduce((sum, r) => sum + r.amount, 0);
  const collected = base.filter((r) => r.status === "PAID").reduce((sum, r) => sum + r.amount, 0);
  const unpaidRows = base.filter((r) => r.status === "UNPAID");
  const outstanding = unpaidRows.reduce((sum, r) => sum + r.amount, 0);
  const rate = expected > 0 ? Math.round((collected / expected) * 100) : 0;

  const hasFilters =
    query.trim() !== "" || monthFilter !== CURRENT_MONTH || courseFilter !== "ALL" || statusFilter !== "ALL";

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = base.filter(
      (r) =>
        (statusFilter === "ALL" || r.status === statusFilter) &&
        (!q || r.studentName.toLowerCase().includes(q) || r.regNo.toLowerCase().includes(q))
    );
    list.sort((a, b) => {
      if (!sortKey) {
        return statusOrder[a.status] - statusOrder[b.status] || a.studentName.localeCompare(b.studentName);
      }
      const result = sortKey === "name" ? a.studentName.localeCompare(b.studentName) : a.amount - b.amount;
      return sortDir === "asc" ? result : -result;
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, monthFilter, courseFilter, statusFilter, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);
  const from = sorted.length === 0 ? 0 : start + 1;
  const to = start + pageRows.length;

  const monthLabel = monthFilter === "ALL" ? "All months" : monthFilter;

  function clearFilters() {
    setQuery("");
    setMonthFilter(CURRENT_MONTH);
    setCourseFilter("ALL");
    setStatusFilter("ALL");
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
            <h1 className="sr-only">Payments</h1>
            {IS_SAMPLE_DATA && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">Record and track monthly class fees.</p>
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
            onClick={() => exportCsv(sorted, monthLabel)}
            disabled={sorted.length === 0}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        <Stat label="Expected" value={money(expected)} note={monthLabel} icon={Wallet} iconTint="bg-brand-50 text-brand-700" />
        <Stat
          label="Collected"
          value={money(collected)}
          note={`${rate}% of expected`}
          icon={CheckCircle2}
          iconTint="bg-emerald-50 text-emerald-600"
        />
        <Stat
          label="Outstanding"
          value={money(outstanding)}
          icon={AlertCircle}
          iconTint="bg-rose-50 text-rose-600"
          valueTint={outstanding > 0 ? "text-rose-600" : "text-slate-900"}
        />
        <Stat
          label="Unpaid payments"
          value={unpaidRows.length}
          note={`${new Set(unpaidRows.map((r) => r.studentId)).size} students`}
          icon={Users}
          iconTint="bg-slate-100 text-slate-600"
          valueTint={unpaidRows.length > 0 ? "text-rose-600" : "text-slate-900"}
        />
      </div>

      {/* Table card */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Toolbar */}
        <div className="grid gap-3 border-b border-slate-200 p-3 sm:p-4 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_170px_170px_160px]">
          <div className="relative md:col-span-3 xl:col-span-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or registration number"
              aria-label="Search payments"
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
          <SelectBox icon={CalendarDays} value={monthFilter} onChange={setMonthFilter} label="Filter by month">
            <option value="ALL">All months</option>
            {MONTHS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </SelectBox>
          <SelectBox icon={BookOpen} value={courseFilter} onChange={setCourseFilter} label="Filter by class">
            <option value="ALL">All classes</option>
            {courseOptions.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectBox>
          <SelectBox icon={Filter} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="PAID">Paid</option>
            <option value="UNPAID">Unpaid</option>
            <option value="UPCOMING">Not due</option>
          </SelectBox>
        </div>

        {sorted.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Search size={20} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">No payments found</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              {hasFilters
                ? "Nothing matches your search or filters. Try a different name or clear the filters."
                : "There are no payments to show yet."}
            </p>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile list */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {pageRows.map((r) => (
                <li
                  key={r.key}
                  onClick={() => openStudent(r.studentId)}
                  className="flex cursor-pointer items-start gap-3 px-4 py-4 transition hover:bg-slate-50"
                >
                  <Avatar id={r.studentId} name={r.studentName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{r.studentName}</p>
                        <p className="truncate text-xs text-slate-500">{r.regNo}</p>
                      </div>
                      <StatusLabel status={r.status} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {r.course} &middot; {r.month}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold tabular-nums text-slate-900">{money(r.amount)}</span>
                      <span className="truncate text-xs text-slate-500">{detail(r)}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <RowButton
                        row={r}
                        onPay={() => setModal({ kind: "pay", row: r })}
                        onUnpay={() => setModal({ kind: "unpay", row: r })}
                      />
                      <ViewLink id={r.studentId} name={r.studentName} />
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
                    <th className="px-5 py-3">Class</th>
                    <th className="px-5 py-3">Month</th>
                    <th className="px-5 py-3">
                      <SortHeader
                        label="Amount"
                        active={sortKey === "amount"}
                        dir={sortDir}
                        onClick={() => toggleSort("amount")}
                      />
                    </th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment details</th>
                    <th className="px-5 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((r) => (
                    <tr
                      key={r.key}
                      tabIndex={0}
                      onClick={() => openStudent(r.studentId)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && e.target === e.currentTarget) openStudent(r.studentId);
                      }}
                      className="cursor-pointer transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar id={r.studentId} name={r.studentName} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{r.studentName}</p>
                            <p className="truncate text-xs text-slate-500">{r.regNo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{r.course}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{r.month}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium tabular-nums text-slate-900">
                        {money(r.amount)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <StatusLabel status={r.status} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">{detail(r)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <RowButton
                            row={r}
                            onPay={() => setModal({ kind: "pay", row: r })}
                            onUnpay={() => setModal({ kind: "unpay", row: r })}
                          />
                          <ViewLink id={r.studentId} name={r.studentName} />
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
              {sorted.length === 1 ? "payment" : "payments"}
              {sorted.length !== base.length ? ` (${base.length} in total)` : ""}
              <span className="hidden sm:inline"> &middot; Inactive students are not included</span>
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

      {modal?.kind === "pay" && (
        <Modal title="Mark as paid" onClose={() => setModal(null)}>
          <PayForm
            studentName={modal.row.studentName}
            course={modal.row.course}
            month={modal.row.month}
            amount={modal.row.amount}
            onCancel={() => setModal(null)}
            onSave={(d) => {
              studentStore.markPaid(modal.row.studentId, modal.row.course, modal.row.month, d);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "unpay" && (
        <Modal title="Mark as unpaid" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">
              {modal.row.course} ({modal.row.month})
            </span>{" "}
            will be locked again for {modal.row.studentName}, and the payment details for it are removed.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                studentStore.markUnpaid(modal.row.studentId, modal.row.course, modal.row.month);
                setModal(null);
              }}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-200"
            >
              Mark unpaid
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
