import { TeacherSubjectCard } from "../../components/TeacherSubjectCard";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { useStudents } from "../../data/studentStore";
import { useTeacherLessons } from "../../data/teacherLessonStore";

export default function TeacherSubjects() {
  const teacher = useTeacherContext();
  const students = useStudents();
  const all = useTeacherLessons();

  function studentCount(course: string) {
    return students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === course)).length;
  }

  return (
    <div className="w-full space-y-5">
      <div>
        <h2 className="text-2xl font-bold">My subjects</h2>
        <p className="text-sm text-slate-500">Open a subject to manage its lessons and see its students.</p>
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
              published={all.filter((l) => l.course === c && l.published).length}
              drafts={all.filter((l) => l.course === c && !l.published).length}
            />
          ))}
        </div>
      )}
    </div>
  );
}
