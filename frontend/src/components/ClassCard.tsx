import { Link } from "react-router-dom";
import { BookOpen, Lock, Unlock } from "lucide-react";
import { CURRENT_MONTH, type Student } from "../data/studentStore";
import { isOpen, openLessons } from "../data/portalStore";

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
  const enrollment = student.enrollments.find((e) => e.course === course);
  const open = openLessons(student, course);
  const doneCount = open.filter((l) => done.includes(l.id)).length;
  const percent = open.length > 0 ? Math.round((doneCount / open.length) * 100) : 0;
  const thisOpen = isOpen(student, course, CURRENT_MONTH);

  return (
    <Link
      to={`/student/classes/${encodeURIComponent(course)}`}
      className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-300 hover:shadow-md sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <BookOpen size={20} />
          </div>
          <div>
            <p className="font-semibold">{course}</p>
            <p className="text-xs text-slate-500">{CURRENT_MONTH}</p>
          </div>
        </div>
        {thisOpen ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
            <Unlock size={12} />
            Open
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
            <Lock size={12} />
            Locked
          </span>
        )}
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {open.length === 0 ? "No lessons open yet" : `${doneCount} of ${open.length} lessons done`}
      </p>

      {showMonths && enrollment && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {enrollment.payments.map((p) => {
            const paid = p.status === "PAID";
            return (
              <span
                key={p.month}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                  paid ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {paid ? <Unlock size={12} /> : <Lock size={12} />}
                {p.month.split(" ")[0]}
              </span>
            );
          })}
        </div>
      )}
    </Link>
  );
}
