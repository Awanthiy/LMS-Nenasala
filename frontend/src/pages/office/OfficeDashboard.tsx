import {
  BookOpen,
  CalendarCheck,
  CreditCard,
  UserCheck,
  Users,
  Clock,
  ChevronRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

function StatCard({
  label,
  value,
  icon: Icon,
  tint,
}: {
  label: string;
  value: number | string;
  icon: any;
  tint: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <p className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          {value}
        </p>
      </div>

      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}
      >
        <Icon size={20} />
      </div>
    </div>
  );
}

function QuickAction({
  title,
  description,
  icon: Icon,
  onClick,
}: {
  title: string;
  description: string;
  icon: any;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-200 hover:bg-slate-50"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        <Icon size={20} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-800">{title}</p>

        <p className="mt-0.5 text-xs text-slate-500">
          {description}
        </p>
      </div>

      <ChevronRight
        size={18}
        className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
      />
    </button>
  );
}

export default function OfficeDashboard() {
  const navigate = useNavigate();

  return (
    <div className="w-full space-y-5 sm:space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Office Dashboard
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage students, payments, classes and daily office activities.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">

        <StatCard
          label="Total Students"
          value={248}
          icon={Users}
          tint="bg-brand-50 text-brand-700"
        />

        <StatCard
          label="Active Students"
          value={221}
          icon={UserCheck}
          tint="bg-green-50 text-green-700"
        />

        <StatCard
          label="Today's Payments"
          value="Rs. 18,500"
          icon={CreditCard}
          tint="bg-blue-50 text-blue-700"
        />

        <StatCard
          label="Pending Payments"
          value={17}
          icon={Clock}
          tint="bg-red-50 text-red-700"
        />

      </div>

      {/* Main area */}
      <div className="grid gap-5 lg:grid-cols-3">

        {/* Quick Actions */}
        <section className="lg:col-span-2">

          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Quick Actions
            </h2>

            <p className="text-xs text-slate-500">
              Frequently used office functions
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">

            <QuickAction
              title="Register Student"
              description="Create a new student account"
              icon={UserCheck}
              onClick={() => navigate("/office/students/new")}
            />

            <QuickAction
              title="Record Payment"
              description="Add a student's monthly payment"
              icon={CreditCard}
              onClick={() => navigate("/office/payments/new")}
            />

            <QuickAction
              title="Student List"
              description="Search and view student records"
              icon={Users}
              onClick={() => navigate("/office/students")}
            />

            <QuickAction
              title="Classes"
              description="View classes and enrollments"
              icon={BookOpen}
              onClick={() => navigate("/office/classes")}
            />

          </div>
        </section>

        {/* Today's Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <CalendarCheck size={19} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">
                Today's Summary
              </h2>

              <p className="text-xs text-slate-500">
                Office activity
              </p>
            </div>

          </div>

          <div className="mt-5 space-y-4">

            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">
                New registrations
              </span>

              <span className="font-semibold text-slate-800">
                4
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">
                Payments received
              </span>

              <span className="font-semibold text-slate-800">
                12
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">
                Classes today
              </span>

              <span className="font-semibold text-slate-800">
                8
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">
                Pending payments
              </span>

              <span className="font-semibold text-red-600">
                17
              </span>
            </div>

          </div>
        </section>

      </div>

      {/* Recent Payments */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

          <div>
            <h2 className="font-semibold text-slate-900">
              Recent Payments
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Latest payments recorded by the office
            </p>
          </div>

          <button
            onClick={() => navigate("/office/payments")}
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            View all
          </button>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">

                <th className="px-5 py-3">
                  Student
                </th>

                <th className="px-5 py-3">
                  Class
                </th>

                <th className="px-5 py-3">
                  Amount
                </th>

                <th className="px-5 py-3">
                  Date
                </th>

                <th className="px-5 py-3">
                  Status
                </th>

              </tr>
            </thead>

            <tbody>

              <tr className="border-b border-slate-100">

                <td className="px-5 py-4 font-medium">
                  Kasun Perera
                </td>

                <td className="px-5 py-4 text-slate-500">
                  Mathematics
                </td>

                <td className="px-5 py-4 font-medium">
                  Rs. 2,500
                </td>

                <td className="px-5 py-4 text-slate-500">
                  Today
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    Paid
                  </span>
                </td>

              </tr>

              <tr className="border-b border-slate-100">

                <td className="px-5 py-4 font-medium">
                  Nethmi Silva
                </td>

                <td className="px-5 py-4 text-slate-500">
                  Science
                </td>

                <td className="px-5 py-4 font-medium">
                  Rs. 3,000
                </td>

                <td className="px-5 py-4 text-slate-500">
                  Today
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    Paid
                  </span>
                </td>

              </tr>

              <tr>

                <td className="px-5 py-4 font-medium">
                  Dinesh Fernando
                </td>

                <td className="px-5 py-4 text-slate-500">
                  English
                </td>

                <td className="px-5 py-4 font-medium">
                  Rs. 2,000
                </td>

                <td className="px-5 py-4 text-slate-500">
                  Yesterday
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    Paid
                  </span>
                </td>

              </tr>

            </tbody>

          </table>

        </div>

      </section>

    </div>
  );
}
