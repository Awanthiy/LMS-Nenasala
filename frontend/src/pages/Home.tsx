import { GraduationCap, UserRound, Presentation, ShieldCheck } from "lucide-react";
import { RoleCard } from "../components/RoleCard";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function Home() {
  return (
    <div className="min-h-screen bg-orange-50/60">
      <header className="border-b border-orange-100 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white">
              <GraduationCap size={20} />
            </div>
            <div className="leading-tight">
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                Nenasala
              </p>
              <p className="text-sm font-bold">Learning Portal</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">{getGreeting()}</p>
        </div>
      </header>

      <section className="px-4 py-12 text-center sm:py-16">
        <h1 className="text-3xl font-extrabold sm:text-5xl">
          Nenasala <span className="text-orange-600">Learning Portal</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm text-slate-600 sm:text-base">
          Everything you need - lessons, notes, announcements and your monthly
          course access, all in one place.
        </p>
      </section>

      <main className="mx-auto max-w-5xl px-4 pb-16">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white">
            <GraduationCap size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold">Sign in</h2>
            <p className="text-xs text-slate-500">Choose your account type to continue.</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <RoleCard
            title="Student Login"
            description="Watch lessons and download notes"
            to="/login?role=student"
            icon={UserRound}
            gradient="from-orange-500 to-amber-700"
          />
          <RoleCard
            title="Teacher Login"
            description="Manage lessons and announcements"
            to="/login?role=teacher"
            icon={Presentation}
            gradient="from-sky-500 to-blue-700"
          />
          <RoleCard
            title="Admin Login"
            description="Manage users, courses and payments"
            to="/login?role=admin"
            icon={ShieldCheck}
            gradient="from-slate-600 to-slate-900"
          />
        </div>
      </main>

      <footer className="border-t border-orange-100 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Nenasala LMS
      </footer>
    </div>
  );
}

