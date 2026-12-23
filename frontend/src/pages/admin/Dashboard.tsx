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
  AlertTriangle,
  X,
  type LucideIcon,
} from "lucide-react";
import { StatCard } from "../../components/StatCard";
import { activityStore, useActivity, type ActivityKind } from "../../data/activityStore";
import { paymentSnapshot, percent, timeAgo } from "../../data/dashboardStats";
import { useStaffUsers } from "../../data/userStore";
import { useCourses } from "../../data/courseStore";
import { CURRENT_MONTH, outstandingItems, useStudents } from "../../data/studentStore";
import { useTeachers } from "../../data/teacherStore";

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

function PaymentStatusChart({ total, paid }: { total: number; paid: number }) {
  const unpaid = total - paid;
  const paidPercentage = percent(paid, total);
  const unpaidPercentage = total > 0 ? 100 - paidPercentage : 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-5">
        <h2 className="font-semibold text-slate-900">Payment Status</h2>
        <p className="mt-1 text-xs text-slate-500">Paid and unpaid students for {CURRENT_MONTH}</p>
      </div>

      <div className="flex flex-col items-center gap-5">
        <div
          className="relative h-44 w-44 shrink-0 rounded-full"
          style={{
            background:
              total > 0
                ? `conic-gradient(#10b981 0% ${paidPercentage}%, #fb7185 ${paidPercentage}% 100%)`
                : "#e2e8f0",
          }}
          role="img"
          aria-label={`${paidPercentage}% paid and ${unpaidPercentage}% unpaid`}
        >
          <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-3xl font-bold text-slate-900">{total}</span>
            <span className="mt-1 text-xs text-slate-500">Students</span>
          </div>
        </div>

        <div className="w-full space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              <span className="text-sm font-medium text-slate-600">Paid</span>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-slate-900">{paid}</p>
              <p className="text-xs text-emerald-600">{paidPercentage}%</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-400" />
              <span className="text-sm font-medium text-slate-600">Unpaid</span>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-slate-900">{unpaid}</p>
              <p className="text-xs text-rose-500">{unpaidPercentage}%</p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-400">Active students who have at least one class</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// A CSV file that opens in Excel.
function downloadReport(students: ReturnType<typeof useStudents>) {
  // Text starting with = + - @ would run as a formula in Excel, so it is prefixed with a quote.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = students.map((s) => [
    s.regNo, s.name, s.grade, s.status, s.enrollments.map((e) => e.course).join("; "),
    outstandingItems(s).reduce((n, p) => n + p.amount, 0),
  ]);
  const csv = [["Reg No", "Name", "Grade", "Status", "Classes", "Outstanding (LKR)"], ...rows]
    .map((r) => r.map(cell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  link.download = `students-report-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function AdminDashboard() {
  const activity = useActivity();
  const students = useStudents();
  const teachers = useTeachers();
  const courses = useCourses();
  const officeAccounts = useStaffUsers().filter((u) => u.role === "OFFICE");
  const [notice, setNotice] = useState("");

  const unread = activity.filter((a) => !a.read).length;

  const pay = paymentSnapshot(students);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const joinedThisMonth = students.filter((s) => s.joined.startsWith(thisMonth)).length;
  const inactiveTeachers = teachers.filter((t) => t.status !== "ACTIVE").length;
  const activeCourses = courses.filter((c) => !c.archived).length;

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">Overview for {CURRENT_MONTH}</p>

        <button
          onClick={() => { downloadReport(students); setNotice("Report downloaded."); }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          <FileText size={16} />
          Generate Report
        </button>
      </div>

      {notice && (
        <div className="flex items-start justify-between gap-3 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss" className="shrink-0 text-brand-700">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          label="Total students"
          value={pay.total}
          icon={Users}
          note={joinedThisMonth > 0 ? `+${joinedThisMonth} this month` : `${pay.active} active`}
          noteIcon={joinedThisMonth > 0 ? ArrowUpRight : CheckCircle2}
          noteTone="good"
        />

        <StatCard
          label="Teachers"
          value={teachers.length}
          icon={UserRound}
          note={inactiveTeachers > 0 ? `${inactiveTeachers} inactive` : "All accounts active"}
          noteIcon={inactiveTeachers > 0 ? AlertTriangle : CheckCircle2}
          noteTone={inactiveTeachers > 0 ? "warn" : "good"}
        />

        <StatCard
          label="Active courses"
          value={activeCourses}
          icon={BookOpen}
          note={`${pay.counted} students enrolled`}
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
              Nothing yet. When office staff register a student, record a payment or reset a password, it will show up
              here.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activity.slice(0, 10).map((a) => {
                const { icon: Icon, tone } = kindStyle[a.kind];

                const body = (
                  <>
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                      <Icon size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className={`text-sm ${a.read ? "text-slate-600" : "font-medium text-slate-900"}`}>{a.text}</p>

                      <p className="mt-0.5 text-xs text-slate-400">
                        By {a.by} ({a.byRole === "OFFICE" ? "Office" : "Admin"}) · {timeAgo(a.at)}
                      </p>
                    </div>

                    {!a.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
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
          <PaymentStatusChart total={pay.counted} paid={pay.paid} />

          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Office accounts</h2>
              <Link to="/admin/users" className="text-xs font-semibold text-brand-700 hover:underline">
                Manage
              </Link>
            </div>
            {officeAccounts.length === 0 ? (
              <p className="text-sm text-slate-500">No office accounts yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {officeAccounts.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{u.name}</p>
                      <p className="truncate text-xs text-slate-500">{u.username}</p>
                    </div>
                    <span className={`text-xs font-medium ${u.status === "ACTIVE" ? "text-emerald-600" : "text-rose-600"}`}>
                      {u.status === "ACTIVE" ? "Active" : "Inactive"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
