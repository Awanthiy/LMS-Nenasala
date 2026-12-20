import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, MessageCircle, Plus, Search, X } from "lucide-react";
import { StatusBadge } from "../../components/StudentParts";
import { CourseBadge } from "../../components/CourseParts";
import { EyeLink } from "../../components/ListParts";
import { CURRENT_MONTH, GRADES, money, useStudents, type PayStatus } from "../../data/studentStore";
import { useTeachers } from "../../data/teacherStore";
import { useCourses } from "../../data/courseStore";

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

// Builds a WhatsApp link. Sri Lankan numbers starting with 0 are changed to +94.
function whatsappLink(phone: string, text: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = "94" + digits.slice(1);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export default function OfficeClassDetail() {
  const { id } = useParams();
  const courseList = useCourses();
  const students = useStudents();
  const teachers = useTeachers();
  const course = courseList.find((c) => c.id === Number(id));

  const [filter, setFilter] = useState<"ALL" | "UNPAID">("ALL");
  const [gradeFilter, setGradeFilter] = useState<number | "ALL">("ALL");
  const [query, setQuery] = useState("");

  if (!course) {
    return (
      <div className="w-full space-y-4">
        <Link to="/office/classes" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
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

  const name = course.name;

  const rows = students.flatMap((s) => {
    if (s.status !== "ACTIVE") return [];
    const enrollment = s.enrollments.find((e) => e.course === name);
    if (!enrollment) return [];
    const pay = enrollment.payments.find((p) => p.month === CURRENT_MONTH);
    const thisMonth: PayStatus = pay?.status ?? "UPCOMING";
    return [{ student: s, enrollment, thisMonth, amount: pay?.amount ?? course.fee }];
  });

  const unpaidRows = rows.filter((r) => r.thisMonth === "UNPAID");
  const paidCount = rows.filter((r) => r.thisMonth === "PAID").length;
  const outstanding = unpaidRows.reduce((sum, r) => sum + r.amount, 0);

  const q = query.trim().toLowerCase();
  const byStatus = filter === "UNPAID" ? unpaidRows : rows;
  const shown = byStatus.filter((r) => {
    const matchesGrade = gradeFilter === "ALL" || String(r.student.grade) === String(gradeFilter);
    const matchesQuery =
      !q || r.student.name.toLowerCase().includes(q) || r.student.regNo.toLowerCase().includes(q);
    return matchesGrade && matchesQuery;
  });
  const gradesPresent = GRADES.filter((g) => rows.some((r) => String(r.student.grade) === String(g)));

  const assigned = teachers.filter((t) => t.classes.includes(name));
  const hasActiveTeacher = assigned.some((t) => t.status === "ACTIVE");

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <Link to="/office/classes" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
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

          {!course.archived && (
            <Link
              to="/office/students/new"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:w-auto"
            >
              <Plus size={15} />
              Add student
            </Link>
          )}
        </div>
        {course.archived && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This course is archived. It is not offered when adding students.
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        <Metric label="Monthly fee" value={money(course.fee)} hint="Per student" />
        <Metric
          label="Active students"
          value={rows.length}
          hint={
            gradesPresent.length > 0
              ? `${gradesPresent.length} ${gradesPresent.length === 1 ? "grade" : "grades"}`
              : undefined
          }
        />
        <Metric label="Paid this month" value={`${paidCount} / ${rows.length}`} hint={CURRENT_MONTH} tone="text-green-700" />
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
            <div className="relative mb-3">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or registration number"
                aria-label="Search enrolled students"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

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
                  : q
                    ? "No students match your search."
                    : filter === "UNPAID"
                      ? "Nobody here has an unpaid fee this month."
                      : "No students match this grade."}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {shown.map(({ student, thisMonth, amount }) => {
                  const phone = (student as { phone?: string }).phone ?? "";
                  const reminder =
                    thisMonth === "UNPAID"
                      ? whatsappLink(
                          phone,
                          `Hello ${student.name}, this is a reminder that your ${name} class fee of ${money(amount)} for ${CURRENT_MONTH} is still unpaid. Please pay at the office. Thank you.`,
                        )
                      : null;

                  return (
                    <li key={student.id} className="flex items-center gap-3 py-3">
                      <Avatar
                        name={student.name}
                        photo={(student as { photo?: string }).photo}
                        tone="bg-brand-100 text-brand-800"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{student.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {student.regNo} &middot; Grade {student.grade}
                        </p>
                        {phone && <p className="truncate text-xs tabular-nums text-slate-500">{phone}</p>}
                      </div>
                      <PayPill status={thisMonth} />
                      {reminder && (
                        <a
                          href={reminder}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Send WhatsApp reminder to ${student.name}`}
                          title="Send WhatsApp reminder"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-emerald-600 transition hover:border-emerald-300 hover:bg-emerald-50"
                        >
                          <MessageCircle size={15} />
                        </a>
                      )}
                      <EyeLink to={`/office/students/${student.id}`} label={`View ${student.name}`} />
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              Inactive students are not listed here. Payment status is for {CURRENT_MONTH}.
            </p>
          </Card>
        </div>

        <div className="space-y-5 sm:space-y-6">
          <Card title="Teachers">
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
                        <p className="truncate text-sm font-semibold">{t.name}</p>
                        <p className="text-xs text-slate-500">{t.regNo}</p>
                      </div>
                      <StatusBadge status={t.status} />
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
        </div>
      </div>
    </div>
  );
}
