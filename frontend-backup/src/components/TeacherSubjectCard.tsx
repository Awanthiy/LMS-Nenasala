import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SubjectArt, themeFor } from "./SubjectArt";

export function TeacherSubjectCard({
  course,
  students,
  published,
  drafts,
}: {
  course: string;
  students: number;
  published: number;
  drafts: number;
}) {
  const theme = themeFor(course);
  return (
    <Link
      to={`/teacher/subjects/${encodeURIComponent(course)}`}
      className={`group relative block overflow-hidden rounded-3xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md ${theme.card}`}
    >
      <SubjectArt course={course} className="pointer-events-none absolute -right-3 -top-1 h-28 w-36 sm:h-32 sm:w-44" />
      <div className="relative">
        <h3 className="mt-14 text-xl font-bold text-slate-900">{course}</h3>
        <p className="mt-1 text-sm text-slate-700">
          {students} {students === 1 ? "student" : "students"} &middot; {published} published
          {drafts > 0 ? ` \u00B7 ${drafts} ${drafts === 1 ? "draft" : "drafts"}` : ""}
        </p>
        <div className="mt-3 flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Manage lessons</span>
          <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
}
