import { ClassCard } from "../../components/ClassCard";
import { useStudentContext } from "../../hooks/useStudentContext";
import { usePortal } from "../../data/portalStore";

export default function StudentClasses() {
  const student = useStudentContext();
  const done = usePortal().done[student.id] ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">My subjects</h1>
        <p className="text-sm text-slate-500">Tap a subject to see its months and lessons.</p>
      </div>

      {student.enrollments.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          You are not in any subject yet. Please contact the Nenasala office.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {student.enrollments.map((e) => (
            <ClassCard key={e.course} student={student} course={e.course} done={done} showMonths />
          ))}
        </div>
      )}
    </div>
  );
}




