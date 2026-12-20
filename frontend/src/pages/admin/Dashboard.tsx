import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserRound,
  BookOpen,
  Wallet,
  UserPlus,
  Bell,
  Check,
  CheckCircle2,
  AlertTriangle,
  Layers,
  RefreshCw,
  FileText,
  ArrowUpRight,
  X,
  type LucideIcon,
} from "lucide-react";
import { StatCard } from "../../components/StatCard";
import { DonutChart } from "../../components/DonutChart";

// Sample data only. Real data will come from the API later.
// Set to false once the dashboard is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = true;

const TOTAL_STUDENTS = 128;
const BASE_PAID = 105;
const BASE_UNPAID = TOTAL_STUDENTS - BASE_PAID;
const MONTHLY_FEE = 5000;

interface UnpaidStudent {
  name: string;
  regNo: string;
  course: string;
  months: number; // how many months are unpaid
}

const initialUnpaid: UnpaidStudent[] = [
  { name: "Kavindu Perera", regNo: "NNS-2027-0012", course: "Science", months: 1 },
  { name: "Nethmi Silva", regNo: "NNS-2027-0019", course: "Science", months: 2 },
  { name: "Sahan Fernando", regNo: "NNS-2027-0024", course: "Tamil", months: 1 },
  { name: "Dilini Jayasinghe", regNo: "NNS-2027-0031", course: "Tamil", months: 1 },
  { name: "Ravindu Kumara", regNo: "NNS-2027-0047", course: "English", months: 3 },
];

type Tone = "brand" | "green" | "sky" | "violet";

interface Activity {
  id: number;
  icon: LucideIcon;
  tone: Tone;
  text: string;
  time: string;
}

const toneClass: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-700",
  green: "bg-green-50 text-green-700",
  sky: "bg-sky-50 text-sky-700",
  violet: "bg-violet-50 text-violet-700",
};

const initialActivity: Activity[] = [
  { id: 1, icon: Wallet, tone: "green", text: "Payment recorded for Nethmi Silva", time: "2 hours ago" },
  { id: 2, icon: UserPlus, tone: "brand", text: "New student added: Hansini Rathnayake", time: "Yesterday" },
  { id: 3, icon: Bell, tone: "sky", text: "Notification sent to all students", time: "Yesterday" },
  { id: 4, icon: BookOpen, tone: "violet", text: "Lesson uploaded: Photosynthesis (Science)", time: "2 days ago" },
  { id: 5, icon: UserRound, tone: "sky", text: "Teacher account created: Teacher One", time: "3 days ago" },
];

const quickActions = [
  { to: "/admin/students", label: "Add student", icon: UserPlus },
  { to: "/admin/teachers", label: "Add teacher", icon: UserRound },
  { to: "/admin/payments", label: "Record payment", icon: Wallet },
  { to: "/admin/notifications", label: "Send notification", icon: Bell },
];

function money(value: number) {
  return `LKR ${value.toLocaleString("en-US")}`;
}

function monthsLabel(months: number) {
  return `${months} ${months === 1 ? "month" : "months"}`;
}

function OverdueText({ months }: { months: number }) {
  return (
    <span className={months > 1 ? "font-medium text-rose-700" : "text-slate-600"}>{monthsLabel(months)}</span>
  );
}

function MarkPaidButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
    >
      <Check size={14} />
      Mark paid
    </button>
  );
}

function ConfirmPaidDialog({
  student,
  month,
  onCancel,
  onConfirm,
}: {
  student: UnpaidStudent;
  month: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-paid-title"
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <Check size={22} />
        </div>
        <h3 id="confirm-paid-title" className="mt-3 text-base font-semibold">
          Mark {student.name} as paid?
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          This will record a payment of {money(student.months * MONTHLY_FEE)} up to {month}. Please make sure the
          money was received at the office.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Yes, mark as paid
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [unpaidList, setUnpaidList] = useState(initialUnpaid);
  const [markedPaid, setMarkedPaid] = useState(0);
  const [activity, setActivity] = useState<Activity[]>(initialActivity);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState<UnpaidStudent | null>(null);

  const paidStudents = BASE_PAID + markedPaid;
  const unpaidStudents = BASE_UNPAID - markedPaid;
  const paidPercent = Math.round((paidStudents / TOTAL_STUDENTS) * 100);
  const unpaidPercent = 100 - paidPercent;
  const collected = paidStudents * MONTHLY_FEE;
  const outstanding = unpaidStudents * MONTHLY_FEE;

  const month = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

  function markPaid(regNo: string) {
    const student = unpaidList.find((s) => s.regNo === regNo);
    setUnpaidList((list) => list.filter((s) => s.regNo !== regNo));
    setMarkedPaid((n) => n + 1);
    if (student) {
      setActivity((list) => [
        { id: Date.now(), icon: Wallet, tone: "green", text: `Payment recorded for ${student.name}`, time: "Just now" },
        ...list,
      ]);
    }
  }

  function refresh() {
    setRefreshing(true);
    setUnpaidList(initialUnpaid);
    setMarkedPaid(0);
    setActivity(initialActivity);
    setNotice("");
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Overview for {month}
          {IS_SAMPLE_DATA && (
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              Sample data
            </span>
          )}
        </p>

        <div className="flex gap-2">
          <button
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setNotice("Reports will be available once the backend is ready.")}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <FileText size={16} />
            Generate Report
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-start justify-between gap-3 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss" className="shrink-0 text-brand-700">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {/* Only "Total students" is a real change (+6), so only it keeps an arrow. */}
        <StatCard
          label="Total students"
          value={TOTAL_STUDENTS}
          icon={Users}
          note="+6 this month"
          noteIcon={ArrowUpRight}
          noteTone="good"
        />
        <StatCard
          label="Teachers"
          value={6}
          icon={UserRound}
          note="All accounts active"
          noteIcon={CheckCircle2}
          noteTone="good"
        />
        <StatCard
          label="Active courses"
          value={4}
          icon={BookOpen}
          note="2 batches running"
          noteIcon={Layers}
          noteTone="neutral"
        />
        <StatCard
          label="Unpaid this month"
          value={unpaidStudents}
          icon={Wallet}
          tint="bg-rose-50 text-rose-700"
          note={unpaidStudents > 0 ? "Require follow-up" : "Everyone has paid"}
          noteIcon={unpaidStudents > 0 ? AlertTriangle : CheckCircle2}
          noteTone={unpaidStudents > 0 ? "warn" : "good"}
        />
      </div>

      {/* Row 2: unpaid students + payment status */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-stretch">
        <section className="order-2 flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:order-1 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Unpaid students</h2>
            <Link
              to="/admin/payments"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
            >
              View all
            </Link>
          </div>

          {unpaidList.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No more students in this sample list.</p>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 md:hidden">
                {unpaidList.map((s) => (
                  <li key={s.regNo} className="flex items-center gap-3 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                      {s.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {s.regNo} &middot; {s.course}
                      </p>
                      <p className="truncate text-xs">
                        <span className="font-semibold text-slate-700">{money(s.months * MONTHLY_FEE)}</span>
                        <span className="text-slate-400"> &middot; </span>
                        <OverdueText months={s.months} />
                      </p>
                    </div>
                    <MarkPaidButton onClick={() => setConfirming(s)} />
                  </li>
                ))}
              </ul>

              <div className="hidden md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="pb-2 font-medium">Student</th>
                      <th className="pb-2 font-medium">Reg. No</th>
                      <th className="pb-2 font-medium">Course</th>
                      <th className="pb-2 font-medium">Amount due</th>
                      <th className="pb-2 font-medium">Overdue</th>
                      <th className="pb-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unpaidList.map((s) => (
                      <tr
                        key={s.regNo}
                        className="border-b border-slate-100 transition hover:bg-slate-50 last:border-0"
                      >
                        <td className="py-3 font-medium">{s.name}</td>
                        <td className="py-3 text-slate-600">{s.regNo}</td>
                        <td className="py-3 text-slate-600">{s.course}</td>
                        <td className="py-3 font-semibold text-slate-800">{money(s.months * MONTHLY_FEE)}</td>
                        <td className="py-3">
                          <OverdueText months={s.months} />
                        </td>
                        <td className="py-3 text-right">
                          <MarkPaidButton onClick={() => setConfirming(s)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <p className="mt-auto border-t border-slate-100 pt-3 text-xs text-slate-500">
            Showing {unpaidList.length} of {unpaidStudents} unpaid students
          </p>
        </section>

        <section className="order-1 flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:order-2">
          <h2 className="font-semibold">Payment status</h2>
          <p className="mb-3 text-xs text-slate-500">This month&apos;s fee overview</p>

          <div className="mx-auto w-full max-w-[200px]">
            <DonutChart
              segments={[
                { label: "Paid", value: paidStudents, strokeClass: "stroke-emerald-500" },
                { label: "Unpaid", value: unpaidStudents, strokeClass: "stroke-rose-400" },
              ]}
              centerValue={TOTAL_STUDENTS}
              centerLabel="Students"
            />
          </div>

          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-600">Paid</span>
              <span className="ml-auto font-semibold">{paidPercent}%</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="text-slate-600">Unpaid</span>
              <span className="ml-auto font-semibold">{unpaidPercent}%</span>
            </li>
          </ul>

          <div className="mt-auto grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs text-slate-500">Collected</p>
              <p className="text-sm font-semibold text-emerald-700">{money(collected)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Outstanding</p>
              <p className="text-sm font-semibold text-rose-700">{money(outstanding)}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: recent activity + quick actions */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Recent activity</h2>
          <ul className="divide-y divide-slate-100">
            {activity.slice(0, 6).map(({ id, icon: Icon, tone, text, time }) => (
              <li key={id} className="flex items-center gap-3 py-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClass[tone]}`}>
                  <Icon size={17} />
                </div>
                <p className="min-w-0 flex-1 text-sm text-slate-700">{text}</p>
                <span className="shrink-0 text-xs text-slate-400">{time}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="mb-4 font-semibold">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            {quickActions.map(({ to, label, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-3 text-center text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
              >
                <Icon size={20} className="text-brand-600" />
                {label}
              </Link>
            ))}
          </div>
        </section>
      </div>

      {confirming && (
        <ConfirmPaidDialog
          student={confirming}
          month={month}
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            markPaid(confirming.regNo);
            setConfirming(null);
          }}
        />
      )}
    </div>
  );
}