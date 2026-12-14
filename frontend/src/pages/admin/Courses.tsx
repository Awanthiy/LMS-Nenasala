import { useState } from "react";
import { Search, Plus, RefreshCw, Archive, BookOpen, Users, UserRound } from "lucide-react";
import { Modal } from "../../components/Modal";
import { CourseBadge, CourseForm } from "../../components/CourseParts";
import { Stat, SelectBox, EyeLink } from "../../components/ListParts";
import { money, useStudents } from "../../data/studentStore";
import { useTeachers } from "../../data/teacherStore";
import { courseStore, useCourses, type CourseRecord } from "../../data/courseStore";

type ModalState = null | { kind: "add" };

interface Row extends CourseRecord {
  studentCount: number;
  teacherNames: string[];
}

function TeacherText({ row }: { row: Row }) {
  if (row.teacherNames.length > 0) return <span>{row.teacherNames.join(", ")}</span>;
  if (row.archived) return <span className="text-slate-400">-</span>;
  return <span className="font-medium text-red-700">No teacher</span>;
}

export default function AdminCourses() {
  const courseList = useCourses();
  const students = useStudents();
  const teachers = useTeachers();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

  const rows: Row[] = courseList.map((c) => ({
    ...c,
    studentCount: students.filter(
      (s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === c.name)
    ).length,
    teacherNames: teachers
      .filter((t) => t.status === "ACTIVE" && t.classes.includes(c.name))
      .map((t) => t.name),
  }));

  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    const matchesQuery = !q || r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || (statusFilter === "ACTIVE" ? !r.archived : r.archived);
    return matchesQuery && matchesStatus;
  });

  const activeRows = rows.filter((r) => !r.archived);
  const archivedCount = rows.length - activeRows.length;
  const enrolled = activeRows.reduce((sum, r) => sum + r.studentCount, 0);
  const withoutTeacher = activeRows.filter((r) => r.teacherNames.length === 0).length;

  function refresh() {
    setRefreshing(true);
    courseStore.reset();
    setQuery("");
    setStatusFilter("ALL");
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Manage courses and monthly fees
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            Sample data
          </span>
        </p>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            onClick={refresh}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:flex-none"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setModal({ kind: "add" })}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:flex-none"
          >
            <Plus size={16} />
            Add course
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Active courses" value={activeRows.length} icon={BookOpen} tint="bg-brand-50 text-brand-700" />
        <Stat label="Archived" value={archivedCount} icon={Archive} tint="bg-slate-100 text-slate-600" />
        <Stat label="Students enrolled" value={enrolled} icon={Users} tint="bg-green-50 text-green-700" />
        <Stat
          label="Without teacher"
          value={withoutTeacher}
          icon={UserRound}
          tint={withoutTeacher > 0 ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}
        />
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 md:grid-cols-[1fr_230px]">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses"
            aria-label="Search courses"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <SelectBox icon={BookOpen} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
          <option value="ALL">All courses</option>
          <option value="ACTIVE">Active</option>
          <option value="ARCHIVED">Archived</option>
        </SelectBox>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="py-14 text-center text-sm text-slate-500">No courses match your search.</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <BookOpen size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.name}</p>
                    <p className="text-xs font-semibold text-slate-800">{money(r.fee)} / month</p>
                    <p className="text-xs text-slate-500">
                      {r.studentCount} {r.studentCount === 1 ? "student" : "students"} &middot;{" "}
                      <TeacherText row={r} />
                    </p>
                    <div className="mt-1.5">
                      <CourseBadge archived={r.archived} />
                    </div>
                  </div>
                  <EyeLink to={`/admin/courses/${r.id}`} label={`View ${r.name}`} />
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Monthly fee</th>
                    <th className="px-5 py-3.5">Teachers</th>
                    <th className="px-5 py-3.5">Students</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-semibold">{r.name}</p>
                        <p className="max-w-xs truncate text-xs text-slate-400">{r.description || "No description"}</p>
                      </td>
                      <td className="px-5 py-4 font-medium">{money(r.fee)}</td>
                      <td className="px-5 py-4 text-slate-600">
                        <TeacherText row={r} />
                      </td>
                      <td className="px-5 py-4 text-slate-600">{r.studentCount}</td>
                      <td className="px-5 py-4">
                        <CourseBadge archived={r.archived} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <EyeLink to={`/admin/courses/${r.id}`} label={`View ${r.name}`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Showing {filtered.length} of {rows.length} courses
        </p>
      </section>

      {modal?.kind === "add" && (
        <Modal title="Add course" onClose={() => setModal(null)}>
          <CourseForm
            onCancel={() => setModal(null)}
            onSave={(name, input) => {
              courseStore.add(name, input);
              setModal(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
