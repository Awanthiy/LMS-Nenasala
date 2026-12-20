import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Archive, ArchiveRestore, BookOpen, ClipboardList, ListChecks, Plus, X } from "lucide-react";
import { Modal } from "../../components/Modal";
import { inputClass, StatusBadge } from "../../components/StudentParts";
import { CourseBadge } from "../../components/CourseParts";
import { EyeLink } from "../../components/ListParts";
import { CURRENT_MONTH, GRADES, MONTHS, money, useStudents, type PayStatus } from "../../data/studentStore";
import { teacherStore, useTeachers } from "../../data/teacherStore";
import { courseStore, useCourses } from "../../data/courseStore";
import { useTeacherLessons } from "../../data/teacherLessonStore";
import { useAssignments } from "../../data/assignmentStore";
import { useQuizzes } from "../../data/quizStore";

type ModalState = null | { kind: "archive" } | { kind: "assign" } | { kind: "removeTeacher"; teacherId: number };

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Metric({
  label,
  value,
  hint,
  tone = "text-slate-900",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="bg-white p-4 sm:p-5">
      <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
      <p className={`mt-1.5 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${tone}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function PayPill({ status }: { status: PayStatus }) {
  if (status === "PAID") {
    return <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Paid</span>;
  }
  if (status === "UNPAID") {
    return <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">Unpaid</span>;
  }
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Not due</span>;
}

function Avatar({ name, photo, tone }: { name: string; photo?: string; tone: string }) {
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${tone}`}>
      {photo ? <img src={photo} alt="" className="h-full w-full rounded-full object-cover" /> : name.charAt(0)}
    </div>
  );
}

function AssignTeacherForm({
  options,
  onCancel,
  onSave,
}: {
  options: { id: number; label: string }[];
  onCancel: () => void;
  onSave: (teacherId: number) => void;
}) {
  const [value, setValue] = useState(options[0]?.id ?? 0);

  if (options.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600">There are no other active teachers to assign.</p>
        <div className="flex justify-end">
          <button onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="assign-teacher" className="mb-1.5 block text-sm font-medium">
          Teacher
        </label>
        <select
          id="assign-teacher"
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className={`${inputClass} bg-white`}
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
          Cancel
        </button>
        <button
          onClick={() => onSave(value)}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Assign teacher
        </button>
      </div>
    </div>
  );
}

export default function AdminCourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const courseList = useCourses();
  const students = useStudents();
  const teachers = useTeachers();
  const lessons = useTeacherLessons();
  const assignments = useAssignments();
  const quizzes = useQuizzes();
  const course = courseList.find((c) => c.id === Number(id));

  const [modal, setModal] = useState<ModalState>(null);
  const [filter, setFilter] = useState<"ALL" | "UNPAID">("ALL");
  const [gradeFilter, setGradeFilter] = useState<number | "ALL">("ALL");

  if (!course) {
    return (
      <div className="w-full space-y-4">
        <Link to="/admin/courses" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
          <ArrowLeft size={16} /> Back to courses
        </Link>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-semibold">Course not found</p>
          <p className="mt-1 text-sm text-slate-500">
            This is sample data, so courses added earlier disappear when the page is refreshed.
          </p>
        </div>
      </div>
    );
  }

  const courseId = course.id;
  const name = course.name;

  const rows = students.flatMap((s) => {
    if (s.status !== "ACTIVE") return [];
    const enrollment = s.enrollments.find((e) => e.course === name);
    if (!enrollment) return [];
    const pay = enrollment.payments.find((p) => p.month === CURRENT_MONTH);
    const thisMonth: PayStatus = pay?.status ?? "UPCOMING";
    return [{ student: s, enrollment, thisMonth, amount: pay?.amount ?? 0 }];
  });

  const unpaidRows = rows.filter((r) => r.thisMonth === "UNPAID");
  const byStatus = filter === "UNPAID" ? unpaidRows : rows;
  const shown = byStatus.filter((r) => gradeFilter === "ALL" || String(r.student.grade) === String(gradeFilter));
  const gradesPresent = GRADES.filter((g) => rows.some((r) => String(r.student.grade) === String(g)));
  const collected = rows.filter((r) => r.thisMonth === "PAID").reduce((sum, r) => sum + r.amount, 0);
  const outstanding = unpaidRows.reduce((sum, r) => sum + r.amount, 0);

  const monthRows = MONTHS.map((month) => {
    let paid = 0;
    let unpaid = 0;
    let amount = 0;
    rows.forEach((r) => {
      const p = r.enrollment.payments.find((x) => x.month === month);
      if (!p) return;
      if (p.status === "PAID") {
        paid += 1;
        amount += p.amount;
      } else if (p.status === "UNPAID") {
        unpaid += 1;
      }
    });
    return { month, paid, due: paid + unpaid, amount };
  });

  const assigned = teachers.filter((t) => t.classes.includes(name));
  const hasActiveTeacher = assigned.some((t) => t.status === "ACTIVE");
  const assignable = teachers
    .filter((t) => t.status === "ACTIVE" && !t.classes.includes(name))
    .map((t) => ({ id: t.id, label: `${t.name} (${t.regNo})` }));
  const removing = modal?.kind === "removeTeacher" ? teachers.find((t) => t.id === modal.teacherId) : undefined;

  const courseLessons = lessons.filter((l) => l.course === name);
  const publishedLessons = courseLessons.filter((l) => l.published).length;
  const draftLessons = courseLessons.length - publishedLessons;
  const courseAssignments = assignments.filter((a) => a.course === name);
  const toMark = courseAssignments.reduce((n, a) => n + a.submissions.filter((s) => s.status === "SUBMITTED").length, 0);
  const courseQuizzes = quizzes.filter((q) => q.course === name);
  const quizAttempts = courseQuizzes.reduce((n, q) => n + q.attempts.length, 0);

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <Link to="/admin/courses" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft size={16} /> Back to courses
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <BookOpen size={26} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold">{name}</h2>
              <CourseBadge archived={course.archived} />
            </div>
            <p className="text-sm text-slate-500">{course.description || "No description"}</p>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <button
              onClick={() => navigate(`/admin/courses/${course.id}/edit`)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
            >
              <Pencil size={15} />
              Edit
            </button>
            {course.archived ? (
              <button
                onClick={() => courseStore.setArchived(courseId, false)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-green-300 px-3.5 py-2.5 text-sm font-semibold text-green-700 hover:bg-green-50 sm:flex-none"
              >
                <ArchiveRestore size={15} />
                Restore
              </button>
            ) : (
              <button
                onClick={() => setModal({ kind: "archive" })}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 px-3.5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 sm:flex-none"
              >
                <Archive size={15} />
                Archive
              </button>
            )}
          </div>
        </div>
        {course.archived && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This course is archived. It is not offered when adding students or assigning teachers.
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        <Metric label="Monthly fee" value={money(course.fee)} hint="Per student" />
        <Metric label="Active students" value={rows.length} hint={gradesPresent.length > 0 ? `${gradesPresent.length} ${gradesPresent.length === 1 ? "grade" : "grades"}` : undefined} />
        <Metric label="Collected" value={money(collected)} hint={CURRENT_MONTH} tone="text-green-700" />
        <Metric
          label="Outstanding"
          value={money(outstanding)}
          hint={CURRENT_MONTH}
          tone={outstanding > 0 ? "text-red-700" : "text-slate-900"}
        />
      </div>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">
        <div className="lg:col-span-2">
          <Card
            title="Enrolled students"
            action={
              <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs font-semibold">
                <button
                  onClick={() => setFilter("ALL")}
                  className={`rounded-md px-3 py-1.5 ${filter === "ALL" ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:text-slate-900"}`}
                >
                  All ({rows.length})
                </button>
                <button
                  onClick={() => setFilter("UNPAID")}
                  className={`rounded-md px-3 py-1.5 ${filter === "UNPAID" ? "bg-red-50 text-red-700" : "text-slate-600 hover:text-slate-900"}`}
                >
                  Unpaid ({unpaidRows.length})
                </button>
              </div>
            }
          >
            {gradesPresent.length > 1 && (
              <div className="mb-3 flex flex-wrap gap-2">
                <button
                  onClick={() => setGradeFilter("ALL")}
                  aria-pressed={gradeFilter === "ALL"}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    gradeFilter === "ALL" ? "bg-brand-600 text-white" : "border border-slate-200 text-slate-600 hover:border-brand-300"
                  }`}
                >
                  All grades
                </button>
                {gradesPresent.map((g) => {
                  const on = gradeFilter === g;
                  const count = byStatus.filter((r) => String(r.student.grade) === String(g)).length;
                  return (
                    <button
                      key={g}
                      onClick={() => setGradeFilter(g)}
                      aria-pressed={on}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        on ? "bg-brand-600 text-white" : "border border-slate-200 text-slate-600 hover:border-brand-300"
                      }`}
                    >
                      Grade {g}
                      <span className={`rounded-full px-1.5 ${on ? "bg-white/25" : "bg-slate-100"}`}>{count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {shown.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                {rows.length === 0
                  ? "No active students are in this course yet."
                  : filter === "UNPAID"
                    ? "Nobody here has an unpaid fee this month."
                    : "No students match this grade."}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {shown.map(({ student, thisMonth }) => (
                  <li key={student.id} className="flex items-center gap-3 py-3">
                    <Avatar name={student.name} photo={(student as { photo?: string }).photo} tone="bg-brand-100 text-brand-800" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{student.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {student.regNo} &middot; Grade {student.grade}
                      </p>
                    </div>
                    <PayPill status={thisMonth} />
                    <EyeLink to={`/admin/students/${student.id}`} label={`View ${student.name}`} />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              Inactive students are not listed here. Payment status is for {CURRENT_MONTH}.
            </p>
          </Card>
        </div>

        <div className="space-y-5 sm:space-y-6">
          <Card
            title="Teachers"
            action={
              <button
                onClick={() => setModal({ kind: "assign" })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                <Plus size={14} />
                Assign teacher
              </button>
            }
          >
            {assigned.length === 0 ? (
              <p className={`rounded-lg px-3 py-2 text-sm ${course.archived ? "text-slate-500" : "bg-red-50 text-red-800"}`}>
                {course.archived ? "No teacher is assigned." : "No teacher is assigned yet, so nobody covers this course."}
              </p>
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {assigned.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <Avatar name={t.name} photo={(t as { photo?: string }).photo} tone="bg-sky-50 text-sky-700" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          <Link to={`/admin/teachers/${t.id}`} className="hover:text-brand-700">
                            {t.name}
                          </Link>
                        </p>
                        <p className="text-xs text-slate-500">{t.regNo}</p>
                      </div>
                      <StatusBadge status={t.status} />
                      <button
                        onClick={() => setModal({ kind: "removeTeacher", teacherId: t.id })}
                        aria-label={`Remove ${t.name}`}
                        title="Remove teacher"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
                {!course.archived && !hasActiveTeacher && (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
                    All assigned teachers are inactive, so nobody covers this course.
                  </p>
                )}
              </>
            )}
          </Card>

          <Card title="Learning content">
            <ul className="divide-y divide-slate-100 text-sm">
              <li className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <BookOpen size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Lessons</p>
                  <p className="text-xs text-slate-500">
                    {publishedLessons} published
                    {draftLessons > 0 ? ` · ${draftLessons} ${draftLessons === 1 ? "draft" : "drafts"}` : ""}
                  </p>
                </div>
              </li>
              <li className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <ClipboardList size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Assignments</p>
                  <p className="text-xs text-slate-500">
                    {courseAssignments.length} given · {toMark} to mark
                  </p>
                </div>
              </li>
              <li className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <ListChecks size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Quizzes</p>
                  <p className="text-xs text-slate-500">
                    {courseQuizzes.length} created · {quizAttempts} {quizAttempts === 1 ? "attempt" : "attempts"}
                  </p>
                </div>
              </li>
            </ul>
          </Card>

          <Card title="Collection by month">
            <ul className="space-y-4">
              {monthRows.map((m) => {
                const percent = m.due > 0 ? Math.round((m.paid / m.due) * 100) : 0;
                return (
                  <li key={m.month}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        {m.month}
                        {m.month === CURRENT_MONTH && (
                          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                            This month
                          </span>
                        )}
                      </span>
                      <span className="text-slate-500">{m.due === 0 ? "Not due yet" : `Paid ${m.paid} of ${m.due}`}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${percent}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Collected {money(m.amount)}</p>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      {modal?.kind === "archive" && (
        <Modal title="Archive course" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Archive <span className="font-semibold">{name}</span>? It will no longer be offered when adding students or assigning teachers.
            {rows.length > 0 &&
              ` The ${rows.length} ${rows.length === 1 ? "student" : "students"} already in it stay as they are.`}{" "}
            You can restore it later.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setModal(null)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button
              onClick={() => {
                courseStore.setArchived(courseId, true);
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Archive
            </button>
          </div>
        </Modal>
      )}

      {modal?.kind === "assign" && (
        <Modal title="Assign teacher" onClose={() => setModal(null)}>
          <AssignTeacherForm
            options={assignable}
            onCancel={() => setModal(null)}
            onSave={(teacherId) => {
              teacherStore.assign(teacherId, name);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {removing && (
        <Modal title="Remove teacher" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Remove <span className="font-semibold">{removing.name}</span> from {name}? They will no longer manage this course.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setModal(null)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button
              onClick={() => {
                teacherStore.unassign(removing.id, name);
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Remove teacher
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
