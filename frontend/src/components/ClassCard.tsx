import { Link } from "react-router-dom";
import { ArrowRight, Lock, Unlock } from "lucide-react";
import { CURRENT_MONTH, type Student } from "../data/studentStore";
import { isOpen, openLessons } from "../data/portalStore";
import { SubjectArt, themeFor } from "./SubjectArt";

export function ClassCard({
  student,
  course,
  done,
  showMonths,
}: {
  student: Student;
  course: string;
  done: number[];
  showMonths: boolean;
}) {
  const theme = themeFor(course);
  const enrollment = student.enrollments.find((e) => e.course === course);
  const open = openLessons(student, course);
  const doneCount = open.filter((l) => done.includes(l.id)).length;
  const percent = open.length > 0 ? Math.round((doneCount / open.length) * 100) : 0;
  const thisOpen = isOpen(student, course, CURRENT_MONTH);

  return (
    <Link
      to={`/student/classes/${encodeURIComponent(course)}`}
      className={`group relative block overflow-hidden rounded-3xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md ${theme.card}`}
    >
      <SubjectArt course={course} className="pointer-events-none absolute -right-3 -top-1 h-28 w-36 sm:h-32 sm:w-44" />

      <div className="relative">
        {thisOpen ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-green-700">
            <Unlock size={12} />
            Open
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-xs font-medium text-amber-800">
            <Lock size={12} />
            Locked
          </span>
        )}

        <h3 className="mt-14 text-xl font-bold text-slate-900">{course}</h3>
        <p className="text-xs text-slate-600">{CURRENT_MONTH}</p>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/70">
          <div className={`h-full rounded-full transition-all ${theme.bar}`} style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
          <span>{open.length === 0 ? "No lessons open yet" : `${doneCount} of ${open.length} lessons done`}</span>
          <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
        </div>

        {showMonths && enrollment && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {enrollment.payments.map((p) => {
              const paid = p.status === "PAID";
              return (
                <span
                  key={p.month}
                  className={`inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium ${
                    paid ? "text-green-700" : "text-slate-500"
                  }`}
                >
                  {paid ? <Unlock size={12} /> : <Lock size={12} />}
                  {p.month.split(" ")[0]}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </Link>
  );
}


