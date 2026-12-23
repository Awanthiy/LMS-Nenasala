import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Wallet,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  Ban,
} from "lucide-react";
import { StatCard } from "../../components/StatCard";
import { DonutChart } from "../../components/DonutChart";
import { paymentSnapshot, percent, timeAgo } from "../../data/dashboardStats";
import { CURRENT_MONTH, outstandingItems, studentStore, usePaymentLog, useStudents } from "../../data/studentStore";

const quickActions = [
  { to: "/office/students/new", label: "Add student", icon: UserPlus },
  { to: "/office/payments", label: "Record payment", icon: Wallet },
];

function money(value: number) {
  return `LKR ${value.toLocaleString("en-US")}`;
}

function monthsLabel(months: number) {
  return `${months} ${months === 1 ? "month" : "months"}`;
}

function OverdueText({ months }: { months: number }) {
  return <span className={months > 1 ? "font-medium text-rose-700" : "text-slate-600"}>{monthsLabel(months)}</span>;
}

function RecordLink({ id }: { id: number }) {
  return (
    <Link
      to={`/office/students/${id}`}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
    >
      <Wallet size={14} />
      Record payment
    </Link>
  );
}

export default function OfficeDashboard() {
  const students = useStudents();
  const log = usePaymentLog();
  const [refreshing, setRefreshing] = useState(false);

  const pay = paymentSnapshot(students);
  const paidPercent = percent(pay.paid, pay.counted);
  const unpaidPercent = pay.counted > 0 ? 100 - paidPercent : 0;
  const thisMonth = new Date().toISOString().slice(0, 7);
  const joinedThisMonth = students.filter((s) => s.joined.startsWith(thisMonth)).length;

  // One row for each student who still owes money, with the amount and how many months are overdue.
  const unpaidList = pay.unpaid.map((s) => {
    const items = outstandingItems(s);
    return {
      id: s.id,
      name: s.name,
      regNo: s.regNo,
      course: [...new Set(items.map((i) => i.course))].join(", "),
      amount: items.reduce((sum, i) => sum + i.amount, 0),
      months: Math.max(...s.enrollments.map((e) => e.payments.filter((p) => p.status === "UNPAID").length), 1),
    };
  });
  const shown = unpaidList.slice(0, 8);
  const recent = log.slice(0, 6);

  function refresh() {
    setRefreshing(true);
    studentStore.reset();
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Overview for {CURRENT_MONTH}</p>

        <div className="flex gap-2">
          <button
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <StatCard
          label="Total students"
          value={pay.total}
          icon={Users}
          note={joinedThisMonth > 0 ? `+${joinedThisMonth} this month` : `${pay.active} active`}
          noteIcon={joinedThisMonth > 0 ? ArrowUpRight : CheckCircle2}
          noteTone="good"
        />

        <StatCard
          label="Unpaid this month"
          value={pay.unpaid.length}
          icon={Wallet}
          tint="bg-rose-50 text-rose-700"
          note={pay.unpaid.length > 0 ? "Require follow-up" : "Everyone has paid"}
          noteIcon={pay.unpaid.length > 0 ? AlertTriangle : CheckCircle2}
          noteTone={pay.unpaid.length > 0 ? "warn" : "good"}
        />
      </div>

      {/* Row 2: unpaid students + payment status */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-stretch">
        <section className="order-2 flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:order-1 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Unpaid students</h2>
            <Link
              to="/office/payments"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
            >
              View all
            </Link>
          </div>

          {shown.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No unpaid students for {CURRENT_MONTH}.</p>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 md:hidden">
                {shown.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                      {s.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {s.regNo} &middot; {s.course}
                      </p>
                      <p className="truncate text-xs">
                        <span className="font-semibold text-slate-700">{money(s.amount)}</span>
                        <span className="text-slate-400"> &middot; </span>
                        <OverdueText months={s.months} />
                      </p>
                    </div>
                    <RecordLink id={s.id} />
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
                    {shown.map((s) => (
                      <tr key={s.id} className="border-b border-slate-100 transition hover:bg-slate-50 last:border-0">
                        <td className="py-3 font-medium">{s.name}</td>
                        <td className="py-3 text-slate-600">{s.regNo}</td>
                        <td className="py-3 text-slate-600">{s.course}</td>
                        <td className="py-3 font-semibold text-slate-800">{money(s.amount)}</td>
                        <td className="py-3">
                          <OverdueText months={s.months} />
                        </td>
                        <td className="py-3 text-right">
                          <RecordLink id={s.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <p className="mt-auto border-t border-slate-100 pt-3 text-xs text-slate-500">
            Showing {shown.length} of {unpaidList.length} unpaid students
          </p>
        </section>

        <section className="order-1 flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:order-2">
          <h2 className="font-semibold">Payment status</h2>
          <p className="mb-3 text-xs text-slate-500">This month&apos;s fee overview</p>

          <div className="mx-auto w-full max-w-[200px]">
            <DonutChart
              segments={[
                { label: "Paid", value: pay.paid, strokeClass: "stroke-emerald-500" },
                { label: "Unpaid", value: pay.unpaid.length, strokeClass: "stroke-rose-400" },
              ]}
              centerValue={pay.counted}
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

          <div className="mt-auto grid grid-cols-1 gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-xs text-slate-500">Outstanding</p>
              <p className="text-sm font-semibold text-rose-700">{money(pay.outstanding)}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: recent payments + quick actions */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Recent payments</h2>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No payments recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((e) => {
                const voided = e.action === "VOIDED";
                const Icon = voided ? Ban : Wallet;
                return (
                  <li key={e.id} className="flex items-center gap-3 py-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        voided ? "bg-rose-50 text-rose-700" : "bg-green-50 text-green-700"
                      }`}
                    >
                      <Icon size={17} />
                    </div>
                    <p className="min-w-0 flex-1 text-sm text-slate-700">
                      {voided ? "Payment voided for" : "Payment recorded for"} {e.studentName} ({e.course}, {e.month})
                    </p>
                    <span className="shrink-0 text-xs text-slate-400">{timeAgo(e.at)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="mb-4 font-semibold">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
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
    </div>
  );
}
