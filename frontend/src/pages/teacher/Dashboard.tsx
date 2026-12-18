import { Link } from "react-router-dom";
import { BookOpen, FilePenLine, Users, CheckCircle2, ArrowRight } from "lucide-react";
import { Stat } from "../../components/ListParts";
import { TeacherSubjectCard } from "../../components/TeacherSubjectCard";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { useStudents } from "../../data/studentStore";
import { useTeacherLessons } from "../../data/teacherLessonStore";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function TeacherDashboard() {
  const teacher = useTeacherContext();
  const students = useStudents();
  const all = useTeacherLessons();

  const mine = all.filter((l) => teacher.classes.includes(l.course));
  const published = mine.filter((l) => l.published);
  const drafts = mine.filter((l) => !l.published);

  const myStudents = students.filter(
    (s) => s.status === "ACTIVE" && s.enrollments.some((e) => teacher.classes.includes(e.course))
  );

  function studentCount(course: string) {
    return students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === course)).length;
  }

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <div>
        <h2 className="text-2xl font-bold sm:text-3xl">
          {greeting()}, {teacher.name.split(" ")[0]}
        </h2>
        <p className="text-sm text-slate-500">Here is what is happening in your subjects.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="My subjects" value={teacher.classes.length} icon={BookOpen} tint="bg-brand-50 text-brand-700" />
        <Stat label="Students" value={myStudents.length} icon={Users} tint="bg-sky-50 text-sky-700" />
        <Stat label="Published lessons" value={published.length} icon={CheckCircle2} tint="bg-green-50 text-green-700" />
        <Stat
          label="Drafts"
          value={drafts.length}
          icon={FilePenLine}
          tint={drafts.length > 0 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}
        />
      </div>

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold">My subjects</h2>
          <Link to="/teacher/subjects" className="text-sm font-medium text-brand-700 hover:underline">
            See all
          </Link>
        </div>

        {teacher.classes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
            No subject is assigned to you yet. Please contact the Nenasala office.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {teacher.classes.map((c) => (
              <TeacherSubjectCard
                key={c}
                course={c}
                students={studentCount(c)}
                published={published.filter((l) => l.course === c).length}
                drafts={drafts.filter((l) => l.course === c).length}
              />
            ))}
          </div>
        )}
      </section>

      {drafts.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 font-semibold">Drafts to finish</h2>
          <p className="mb-2 text-sm text-slate-500">Students cannot see these until you publish them.</p>
          <ul className="divide-y divide-slate-100">
            {drafts.map((l) => (
              <li key={l.id}>
                <Link
                  to={`/teacher/subjects/${encodeURIComponent(l.course)}/lessons/${l.id}`}
                  className="flex items-center gap-3 py-3 hover:text-brand-700"
                >
                  <FilePenLine size={18} className="shrink-0 text-amber-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{l.title}</span>
                    <span className="block text-xs text-slate-500">
                      {l.course} &middot; {l.month}
                    </span>
                  </span>
                  <ArrowRight size={16} className="shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
