import { Link } from "react-router-dom";
import { Users, UserRound, BookOpen, Wallet, UserPlus, Megaphone } from "lucide-react";
import { StatCard } from "../../components/StatCard";

// Sample data only. Real data will come from the API later.
const totalStudents = 128;
const paidStudents = 105;
const unpaidStudents = totalStudents - paidStudents;
const paidPercent = Math.round((paidStudents / totalStudents) * 100);

const unpaidList = [
  { name: "Kavindu Perera", regNo: "NNS-2027-0012", course: "Web Development" },
  { name: "Nethmi Silva", regNo: "NNS-2027-0019", course: "Web Development" },
  { name: "Sahan Fernando", regNo: "NNS-2027-0024", course: "Graphic Design" },
  { name: "Dilini Jayasinghe", regNo: "NNS-2027-0031", course: "Graphic Design" },
  { name: "Ravindu Kumara", regNo: "NNS-2027-0047", course: "English" },
];

const quickActions = [
  { to: "/admin/students", label: "Add student", icon: UserPlus },
  { to: "/admin/teachers", label: "Add teacher", icon: UserRound },
  { to: "/admin/payments", label: "Record payment", icon: Wallet },
  { to: "/admin/announcements", label: "New announcement", icon: Megaphone },
];

export default function AdminDashboard() {
  const month = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-500">Overview for {month} (sample data)</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total students" value={totalStudents} icon={Users} />
        <StatCard label="Teachers" value={6} icon={UserRound} tint="bg-sky-50 text-sky-700" />
        <StatCard label="Active courses" value={4} icon={BookOpen} tint="bg-violet-50 text-violet-700" />
        <StatCard label="Unpaid this month" value={unpaidStudents} icon={Wallet} tint="bg-red-50 text-red-700" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Unpaid students</h2>
            <Link to="/admin/payments" className="text-sm font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="pb-2 font-medium">Student</th>
                  <th className="pb-2 font-medium">Reg. No</th>
                  <th className="pb-2 font-medium">Course</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {unpaidList.map((s) => (
                  <tr key={s.regNo} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 font-medium">{s.name}</td>
                    <td className="py-3 text-slate-600">{s.regNo}</td>
                    <td className="py-3 text-slate-600">{s.course}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                        Unpaid
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold">Payment overview</h2>
            <div className="mb-2 flex items-end justify-between">
              <p className="text-3xl font-bold">{paidPercent}%</p>
              <p className="text-sm text-slate-500">
                {paidStudents} of {totalStudents} paid
              </p>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${paidPercent}%` }} />
            </div>
            <div className="mt-3 flex justify-between text-xs text-slate-500">
              <span>Paid: {paidStudents}</span>
              <span>Unpaid: {unpaidStudents}</span>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
