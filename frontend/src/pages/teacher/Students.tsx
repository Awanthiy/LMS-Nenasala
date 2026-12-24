import { useMyGrades } from "../../hooks/useMyGrades";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { useStudents } from "../../data/studentStore";
import { StudentProgress } from "../../components/StudentProgress";

function Pill({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
        active
          ? "bg-brand-600 text-white shadow-md shadow-brand-600/25"
          : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700"
      }`}
    >
      {label}
      <span
        className={`flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
          active ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

export default function TeacherStudents() {
  const teacher = useTeacherContext();
  const GRADES = useMyGrades();
  const students = useStudents();

  const [grade, setGrade] = useState<number | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const mine = useMemo(
    () => students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => teacher.classes.includes(e.course))),
    [students, teacher.classes]
  );

  const q = query.trim().toLowerCase();
  const shown = mine
    .filter((s) => grade === "ALL" || String(s.grade) === String(grade))
    .filter((s) => !q || s.name.toLowerCase().includes(q) || String(s.regNo).toLowerCase().includes(q))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));

  const selected = shown.find((s) => s.id === selectedId) ?? shown[0];
  const subject = teacher.classes.join(", ") || "Your";

  return (
    <div className="w-full space-y-6">
      <section className="rounded-3xl border border-emerald-100 bg-emerald-50 px-5 py-5 sm:px-7">
        <h1 className="text-2xl font-bold text-emerald-950">My students</h1>
        <p className="mt-1 text-sm text-emerald-800">
          {mine.length} {mine.length === 1 ? "student" : "students"} learning {subject}
        </p>
      </section>

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Pick a grade</p>
        <div className="flex flex-wrap gap-2.5">
          <Pill label="All grades" count={mine.length} active={grade === "ALL"} onClick={() => setGrade("ALL")} />
          {GRADES.map((g) => (
            <Pill
              key={g}
              label={`Grade ${g}`}
              count={mine.filter((s) => String(s.grade) === String(g)).length}
              active={grade === g}
              onClick={() => setGrade(g)}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or reg no"
              aria-label="Search students"
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
          </div>

          {shown.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No students here.</p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {shown.map((s) => {
                const active = selected?.id === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.id)}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                        active ? "border-brand-400 bg-brand-50" : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                        {s.name.charAt(0)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{s.name}</span>
                        <span className="block truncate text-xs text-slate-500">
                          {s.regNo} &middot; Grade {s.grade}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-5">
          {selected ? (
            <>
              <section className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xl font-semibold text-brand-800">
                  {selected.name.charAt(0)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold">{selected.name}</h2>
                  <p className="text-sm text-slate-500">
                    {selected.regNo} &middot; Grade {selected.grade}
                  </p>
                </div>
              </section>
              <StudentProgress key={selected.id} student={selected} />
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
              Pick a student to see their assignments and quiz marks.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
