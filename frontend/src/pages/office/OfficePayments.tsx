import { useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Download,
  Check,
  RotateCcw,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Users,
  CalendarDays,
  BookOpen,
  Filter,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { PayForm } from "../../components/PayForm";
import { SelectBox, EyeLink } from "../../components/ListParts";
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

type ModalState =
  | null
  | { kind: "pay"; row: Row }
  | { kind: "unpay"; row: Row };

const statusOrder: Record<PayStatus, number> = {
  UNPAID: 0,
  PAID: 1,
  UPCOMING: 2,
};

function detail(r: Row) {
  if (r.status !== "PAID") return "-";

  const method = r.method ? methodLabels[r.method] : "-";

  return `${fmtDate(r.date)} · ${method}${
    r.reference ? ` · ${r.reference}` : ""
  }`;
}

function StatusPill({ status }: { status: PayStatus }) {
  if (status === "PAID") {
    return (
      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
        Paid
      </span>
    );
  }

  if (status === "UNPAID") {
    return (
      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
        Unpaid
      </span>
    );
  }

  return (
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
      Not due
    </span>
  );
}

function MoneyStat({
  label,
  value,
  note,
  icon: Icon,
  tint,
}: {
  label: string;
  value: string | number;
  note?: string;
  icon: LucideIcon;
  tint: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-2 text-xl font-bold sm:text-2xl">{value}</p>

      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

function RowButton({
  row,
  onPay,
  onUnpay,
}: {
  row: Row;
  onPay: () => void;
  onUnpay: () => void;
}) {
  if (row.status === "UNPAID") {
    return (
      <button
        onClick={onPay}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
      >
        <Check size={14} />
        Mark paid
      </button>
    );
  }

  if (row.status === "PAID") {
    return (
      <button
        onClick={onUnpay}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
      >
        <RotateCcw size={14} />
        Mark unpaid
      </button>
    );
  }

  return null;
}

function safeCell(value: string | number) {
  let text = String(value);

  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv(rows: Row[], label: string) {
  const header = [
    "Reg. No",
    "Student",
    "Class",
    "Month",
    "Amount (LKR)",
    "Status",
    "Paid date",
    "Method",
    "Reference",
  ];

  const lines = rows.map((r) =>
    [
      r.regNo,
      r.studentName,
      r.course,
      r.month,
      r.amount,
      r.status === "UPCOMING"
        ? "Not due"
        : r.status === "PAID"
        ? "Paid"
        : "Unpaid",
      r.date ?? "",
      r.method ? methodLabels[r.method] : "",
      r.reference ?? "",
    ]
      .map(safeCell)
      .join(",")
  );

  const csv =
    "\uFEFF" + [header.map(safeCell).join(","), ...lines].join("\n");

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" })
  );

  const link = document.createElement("a");
  link.href = url;
  link.download = `payments-${label.replace(/\s+/g, "-").toLowerCase()}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

export default function OfficePayments() {
  const students = useStudents();

  const [monthFilter, setMonthFilter] = useState(CURRENT_MONTH);
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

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

  const courseOptions = useMemo(
    () => Array.from(new Set(all.map((r) => r.course))).sort(),
    [all]
  );

  const base = all.filter(
    (r) =>
      (monthFilter === "ALL" || r.month === monthFilter) &&
      (courseFilter === "ALL" || r.course === courseFilter)
  );

  const due = base.filter((r) => r.status !== "UPCOMING");

  const expected = due.reduce((sum, r) => sum + r.amount, 0);

  const collected = base
    .filter((r) => r.status === "PAID")
    .reduce((sum, r) => sum + r.amount, 0);

  const unpaidRows = base.filter((r) => r.status === "UNPAID");

  const outstanding = unpaidRows.reduce(
    (sum, r) => sum + r.amount,
    0
  );

  const rate =
    expected > 0 ? Math.round((collected / expected) * 100) : 0;

  const q = query.trim().toLowerCase();

  const rows = base
    .filter(
      (r) =>
        (statusFilter === "ALL" || r.status === statusFilter) &&
        (!q ||
          r.studentName.toLowerCase().includes(q) ||
          r.regNo.toLowerCase().includes(q))
    )
    .sort(
      (a, b) =>
        statusOrder[a.status] - statusOrder[b.status] ||
        a.studentName.localeCompare(b.studentName)
    );

  const monthLabel =
    monthFilter === "ALL" ? "All months" : monthFilter;

  function refresh() {
    setRefreshing(true);
    studentStore.reset();

    setMonthFilter(CURRENT_MONTH);
    setCourseFilter("ALL");
    setStatusFilter("ALL");
    setQuery("");

    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Record and track monthly fees
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            Sample data
          </span>
        </p>

        <div className="flex w-full gap-2 sm:w-auto">
          <button
            onClick={refresh}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:flex-none"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => exportCsv(rows, monthLabel)}
            disabled={rows.length === 0}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MoneyStat
          label="Expected"
          value={money(expected)}
          note={monthLabel}
          icon={Wallet}
          tint="bg-brand-50 text-brand-700"
        />

        <MoneyStat
          label="Collected"
          value={money(collected)}
          note={`${rate}% of expected`}
          icon={CheckCircle2}
          tint="bg-green-50 text-green-700"
        />

        <MoneyStat
          label="Outstanding"
          value={money(outstanding)}
          icon={AlertCircle}
          tint={
            outstanding > 0
              ? "bg-red-50 text-red-700"
              : "bg-slate-100 text-slate-600"
          }
        />

        <MoneyStat
          label="Unpaid payments"
          value={unpaidRows.length}
          note={`${new Set(unpaidRows.map((r) => r.studentId)).size} students`}
          icon={Users}
          tint={
            unpaidRows.length > 0
              ? "bg-red-50 text-red-700"
              : "bg-slate-100 text-slate-600"
          }
        />
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-2 sm:p-4 lg:grid-cols-[1fr_200px_190px_170px]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or registration number"
            aria-label="Search payments"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </div>

        <SelectBox
          icon={CalendarDays}
          value={monthFilter}
          onChange={setMonthFilter}
          label="Filter by month"
        >
          <option value="ALL">All months</option>

          {MONTHS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </SelectBox>

        <SelectBox
          icon={BookOpen}
          value={courseFilter}
          onChange={setCourseFilter}
          label="Filter by class"
        >
          <option value="ALL">All classes</option>

          {courseOptions.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectBox>

        <SelectBox
          icon={Filter}
          value={statusFilter}
          onChange={setStatusFilter}
          label="Filter by status"
        >
          <option value="ALL">All status</option>
          <option value="PAID">Paid</option>
          <option value="UNPAID">Unpaid</option>
          <option value="UPCOMING">Not due</option>
        </SelectBox>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {rows.length === 0 ? (
          <p className="py-14 text-center text-sm text-slate-500">
            No payments match your filters.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((r) => (
                <li key={r.key} className="space-y-3 px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {r.studentName}
                      </p>

                      <p className="text-xs font-semibold text-brand-700">
                        {r.regNo}
                      </p>

                      <p className="text-xs text-slate-500">
                        {r.course} &middot; {r.month}
                      </p>
                    </div>

                    <StatusPill status={r.status} />
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span className="text-sm font-semibold text-slate-800">
                      {money(r.amount)}
                    </span>

                    <span className="truncate">{detail(r)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <RowButton
                      row={r}
                      onPay={() =>
                        setModal({ kind: "pay", row: r })
                      }
                      onUnpay={() =>
                        setModal({ kind: "unpay", row: r })
                      }
                    />

                    <EyeLink
                      to={`/office/students/${r.studentId}`}
                      label={`View ${r.studentName}`}
                    />
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Class</th>
                    <th className="px-5 py-3.5">Month</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">
                      Payment details
                    </th>
                    <th className="px-5 py-3.5 text-right">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.key}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {r.studentName}
                        </p>

                        <p className="text-xs font-semibold text-brand-700">
                          {r.regNo}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {r.course}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {r.month}
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {money(r.amount)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusPill status={r.status} />
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {detail(r)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <RowButton
                            row={r}
                            onPay={() =>
                              setModal({
                                kind: "pay",
                                row: r,
                              })
                            }
                            onUnpay={() =>
                              setModal({
                                kind: "unpay",
                                row: r,
                              })
                            }
                          />

                          <EyeLink
                            to={`/office/students/${r.studentId}`}
                            label={`View ${r.studentName}`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Showing {rows.length} of {base.length} payments
          &middot; Inactive students are not included
        </p>
      </section>

      {modal?.kind === "pay" && (
        <Modal
          title="Mark as paid"
          onClose={() => setModal(null)}
        >
          <PayForm
            studentName={modal.row.studentName}
            course={modal.row.course}
            month={modal.row.month}
            amount={modal.row.amount}
            onCancel={() => setModal(null)}
            onSave={(d) => {
              studentStore.markPaid(
                modal.row.studentId,
                modal.row.course,
                modal.row.month,
                d
              );

              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "unpay" && (
        <Modal
          title="Mark as unpaid"
          onClose={() => setModal(null)}
        >
          <p className="text-sm text-slate-600">
            <span className="font-semibold">
              {modal.row.course} ({modal.row.month})
            </span>{" "}
            will be locked again for {modal.row.studentName},
            and the payment details for it are removed.
          </p>

          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              onClick={() => {
                studentStore.markUnpaid(
                  modal.row.studentId,
                  modal.row.course,
                  modal.row.month
                );

                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Mark unpaid
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
