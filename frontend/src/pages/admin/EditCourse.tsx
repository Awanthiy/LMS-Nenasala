import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Check, FileText, Hash, Wallet, type LucideIcon } from "lucide-react";
import { money } from "../../data/studentStore";
import { teacherStore, useTeachers } from "../../data/teacherStore";
import { courseStore, useCourses } from "../../data/courseStore";

const FEE_CHOICES = [1000, 1500, 2000, 2500, 3000];

type Update = Parameters<typeof courseStore.update>[1];

function inputClass(error?: string) {
  return `h-11 w-full rounded-lg border bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
    error
      ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
      : "border-slate-200 hover:border-slate-300 focus:border-brand-400 focus:ring-brand-100"
  }`;
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({
  id,
  label,
  icon: Icon,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <Icon size={16} className="pointer-events-none absolute left-3.5 top-3.5 text-slate-400" />
        {children}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

function EditCourseForm({ courseId }: { courseId: number }) {
  const navigate = useNavigate();
  const courses = useCourses();
  const allTeachers = useTeachers();
  const course = courses.find((c) => c.id === courseId)!;

  const name = course.name;
  const detail = `/admin/courses/${courseId}`;

  const assignedIds = allTeachers.filter((t) => t.classes.includes(name)).map((t) => t.id);
  const listed = allTeachers.filter((t) => t.status === "ACTIVE" || assignedIds.includes(t.id));

  const [fee, setFee] = useState(String(course.fee));
  const [description, setDescription] = useState(course.description ?? "");
  const [picked, setPicked] = useState<number[]>(assignedIds);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const feeNumber = Number(fee);

  function clear(key: string) {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  function toggle(id: number) {
    setPicked((rows) => (rows.includes(id) ? rows.filter((x) => x !== id) : [...rows, id]));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!Number.isInteger(feeNumber) || feeNumber < 100 || feeNumber > 1000000) next.fee = "Enter the monthly fee as a whole number, like 2000.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    courseStore.update(courseId, { fee: feeNumber, description: description.trim() } as unknown as Update);

    picked.filter((id) => !assignedIds.includes(id)).forEach((id) => teacherStore.assign(id, name));
    assignedIds.filter((id) => !picked.includes(id)).forEach((id) => teacherStore.unassign(id, name));

    navigate(detail);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      {/* Left */}
      <div className="space-y-6">
        <Card title="Course details" hint="Change the monthly fee or the description.">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Field
                id="ec-name"
                label="Course name"
                icon={Hash}
                hint="Students and teachers are linked by this name, so it cannot be changed."
              >
                <input id="ec-name" value={name} readOnly className={`${inputClass()} bg-slate-50 text-slate-600`} />
              </Field>
            </div>

            <div className="md:col-span-2">
              <Field id="ec-fee" label="Monthly fee (LKR)" icon={Wallet} error={errors.fee}>
                <input
                  id="ec-fee"
                  inputMode="numeric"
                  value={fee}
                  onChange={(e) => {
                    setFee(e.target.value.replace(/[^\d]/g, ""));
                    clear("fee");
                  }}
                  className={`${inputClass(errors.fee)} tabular-nums`}
                />
              </Field>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {FEE_CHOICES.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setFee(String(f));
                      clear("fee");
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      fee === String(f)
                        ? "bg-brand-600 text-white"
                        : "border border-slate-200 text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                    }`}
                  >
                    {money(f)}
                  </button>
                ))}
              </div>
              {String(course.fee) !== fee && Number.isFinite(feeNumber) && feeNumber > 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  The fee changes from {money(course.fee)} to {money(feeNumber)} per month.
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <div className="flex items-baseline justify-between">
                <label htmlFor="ec-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Description <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <span className="text-xs text-slate-400">{description.length}/200</span>
              </div>
              <div className="relative">
                <FileText size={16} className="pointer-events-none absolute left-3.5 top-3.5 text-slate-400" />
                <textarea
                  id="ec-desc"
                  rows={3}
                  maxLength={200}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="One short sentence about this course."
                  className="w-full resize-y rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
                />
              </div>
            </div>
          </div>
        </Card>

        <Card
          title="Teachers"
          hint={picked.length === 0 ? "No teacher selected. Choose who teaches this course." : `${picked.length} selected`}
        >
          {listed.length === 0 ? (
            <p className="text-sm text-slate-500">There are no active teachers yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {listed.map((t) => {
                const on = picked.includes(t.id);
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => toggle(t.id)}
                    aria-pressed={on}
                    className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
                      on ? "border-brand-400 bg-brand-50" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 text-transparent"
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{t.name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {t.regNo}
                        {t.status !== "ACTIVE" ? " · Inactive" : ""}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Right */}
      <aside className="space-y-6 lg:sticky lg:top-24">
        <Card title="Summary">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <BookOpen size={22} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
              <p className="text-xs text-slate-500">
                {Number.isFinite(feeNumber) && feeNumber > 0 ? `${money(feeNumber)} / month` : "No fee yet"}
              </p>
            </div>
          </div>

          {picked.length === 0 ? (
            <p className="border-t border-slate-100 pt-3 text-sm text-slate-500">No teacher selected.</p>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
              {listed
                .filter((t) => picked.includes(t.id))
                .map((t) => (
                  <li key={t.id} className="py-2 text-slate-700">
                    {t.name}
                  </li>
                ))}
            </ul>
          )}

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => navigate(detail)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </Card>
      </aside>
    </form>
  );
}

export default function AdminEditCourse() {
  const { id } = useParams();
  const courses = useCourses();
  const course = courses.find((c) => c.id === Number(id));

  if (!course) {
    return (
      <div className="w-full space-y-4">
        <Link to="/admin/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft size={16} /> Back to courses
        </Link>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-semibold">Course not found</p>
          <p className="mt-1 text-sm text-slate-500">This is sample data, so courses added earlier disappear when the page is refreshed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <Link
          to={`/admin/courses/${course.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to {course.name}
        </Link>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Edit course</h1>
        <p className="mt-1 text-sm text-slate-500">
          Change the fee, description or teachers. Nothing changes until you press Save changes.
        </p>
      </header>

      <EditCourseForm key={course.id} courseId={course.id} />
    </div>
  );
}
