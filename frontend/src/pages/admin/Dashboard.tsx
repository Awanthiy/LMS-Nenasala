import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserRound,
  BookOpen,
  UserPlus,
  UserCog,
  Bell,
  KeyRound,
  Wallet,
  CheckCircle2,
  CheckCheck,
  Layers,
  FileText,
  ArrowUpRight,
  X,
  type LucideIcon,
} from "lucide-react";
import { StatCard } from "../../components/StatCard";
import { activityStore, useActivity, type ActivityKind } from "../../data/activityStore";

// Sample data only. Connect to API later.
const IS_SAMPLE_DATA = true;

const TOTAL_STUDENTS = 128;
const PAID_STUDENTS = 105;
const UNPAID_STUDENTS = TOTAL_STUDENTS - PAID_STUDENTS;

const paidPercentage = Math.round(
  (PAID_STUDENTS / TOTAL_STUDENTS) * 100
);
const unpaidPercentage = 100 - paidPercentage;

const kindStyle: Record<ActivityKind, { icon: LucideIcon; tone: string }> = {
  PAYMENT: { icon: Wallet, tone: "bg-green-50 text-green-700" },
  STUDENT: { icon: UserPlus, tone: "bg-brand-50 text-brand-700" },
  PASSWORD: { icon: KeyRound, tone: "bg-violet-50 text-violet-700" },
};

const quickActions = [
  { to: "/admin/students/new", label: "Add student", icon: UserPlus },
  { to: "/admin/teachers/new", label: "Add teacher", icon: UserRound },
  { to: "/admin/users", label: "Staff accounts", icon: UserCog },
  { to: "/admin/notifications", label: "Send notification", icon: Bell },
];

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);

  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ${hrs === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(hrs / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function PaymentStatusChart() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-5">
        <h2 className="font-semibold text-slate-900">Payment Status</h2>
        <p className="mt-1 text-xs text-slate-500">
          Paid and unpaid student overview
        </p>
      </div>

      <div className="flex flex-col items-center gap-5">
        {/* Donut Chart */}
        <div
          className="relative h-44 w-44 shrink-0 rounded-full"
          style={{
            background: `conic-gradient(
              #10b981 0% ${paidPercentage}%,
              #fb7185 ${paidPercentage}% 100%
            )`,
          }}
          role="img"
          aria-label={`${paidPercentage}% paid and ${unpaidPercentage}% unpaid`}
        >
          <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-3xl font-bold text-slate-900">
              {TOTAL_STUDENTS}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Total Students
            </span>
          </div>
        </div>

        {/* Payment Details */}
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              <span className="text-sm font-medium text-slate-600">
                Paid
              </span>
            </div>

            <div className="text-right">
              <p className="text-sm font-bold text-slate-900">
                {PAID_STUDENTS}
              </p>
              <p className="text-xs text-emerald-600">
                {paidPercentage}%
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-400" />
              <span className="text-sm font-medium text-slate-600">
                Unpaid
              </span>
            </div>

            <div className="text-right">
              <p className="text-sm font-bold text-slate-900">
                {UNPAID_STUDENTS}
              </p>
              <p className="text-xs text-rose-500">
                {unpaidPercentage}%
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-400">
              Payment summary for all students
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  const activity = useActivity();
  const [notice, setNotice] = useState("");

  const unread = activity.filter((a) => !a.read).length;

  const month = new Date().toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="w-full space-y-5 sm:space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Overview for {month}

          {IS_SAMPLE_DATA && (
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              Sample data
            </span>
          )}
        </p>

        <button
          onClick={() =>
            setNotice("Reports will be available once the backend is ready.")
          }
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          <FileText size={16} />
          Generate Report
        </button>
      </div>

      {/* Report Notice */}
      {notice && (
        <div className="flex items-start justify-between gap-3 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
          <span>{notice}</span>

          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss"
            className="shrink-0 text-brand-700"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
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
      </div>

      {/* Main Dashboard Layout */}
      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">

        {/* LEFT SIDE - Office Activity */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-2">

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              Office activity

              {unread > 0 && (
                <span className="ml-2 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                  {unread} new
                </span>
              )}
            </h2>

            {unread > 0 && (
              <button
                onClick={() => activityStore.markAllRead()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
              >
                <CheckCheck size={14} />
                Mark all as read
              </button>
            )}
          </div>

          {activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Nothing yet. When office staff register a student, record a
              payment or reset a password, it will show up here.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activity.slice(0, 10).map((a) => {
                const { icon: Icon, tone } = kindStyle[a.kind];

                const body = (
                  <>
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}
                    >
                      <Icon size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          a.read
                            ? "text-slate-600"
                            : "font-medium text-slate-900"
                        }`}
                      >
                        {a.text}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-400">
                        By {a.by} (
                        {a.byRole === "OFFICE" ? "Office" : "Admin"}) ·{" "}
                        {timeAgo(a.at)}
                      </p>
                    </div>

                    {!a.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                    )}
                  </>
                );

                return (
                  <li key={a.id}>
                    {a.link ? (
                      <Link
                        to={a.link}
                        onClick={() => activityStore.markRead(a.id)}
                        className="flex items-center gap-3 py-3 transition hover:bg-slate-50"
                      >
                        {body}
                      </Link>
                    ) : (
                      <button
                        onClick={() => activityStore.markRead(a.id)}
                        className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-slate-50"
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* RIGHT SIDE - Payment Chart and Quick Actions */}
        <div className="space-y-5 sm:space-y-6">

          {/* Payment Status Chart */}
          <PaymentStatusChart />

          {/* Quick Actions */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="mb-4 font-semibold">Quick actions</h2>

            <div className="grid grid-cols-2 gap-3">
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
    </div>
  );
}
