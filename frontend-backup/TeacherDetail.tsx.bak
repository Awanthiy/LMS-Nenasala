import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, KeyRound, Power, Plus, X } from "lucide-react";
import { Modal } from "../../components/Modal";
import { inputClass, StatusBadge, ResetPasswordForm } from "../../components/StudentParts";
import { TeacherForm, TeacherCredentials } from "../../components/TeacherParts";
import { PickClassForm } from "../../components/ListParts";
import { courseNames, fmtDate, fmtDateTime, useStudents } from "../../data/studentStore";
import { teacherStore, useTeachers } from "../../data/teacherStore";

type ModalState =
  | null
  | { kind: "edit" }
  | { kind: "reset" }
  | { kind: "deactivate" }
  | { kind: "addClass" }
  | { kind: "removeClass"; course: string }
  | { kind: "credentials"; password: string };

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

export default function AdminTeacherDetail() {
  const { id } = useParams();
  const teachers = useTeachers();
  const students = useStudents();
  const teacher = teachers.find((t) => t.id === Number(id));

  const [modal, setModal] = useState<ModalState>(null);
  const [notes, setNotes] = useState(teacher?.notes ?? "");
  const [notesSaved, setNotesSaved] = useState(false);

  if (!teacher) {
    return (
      <div className="w-full space-y-4">
        <Link
          to="/admin/teachers"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to teachers
        </Link>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-semibold">Teacher not found</p>
          <p className="mt-1 text-sm text-slate-500">
            This is sample data, so teachers added earlier disappear when the page is refreshed.
          </p>
        </div>
      </div>
    );
  }

  const teacherId = teacher.id;
  const active = teacher.status === "ACTIVE";
  const options = courseNames.filter((c) => !teacher.classes.includes(c));

  function studentCount(course: string) {
    return students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === course)).length;
  }

  function saveNotes() {
    teacherStore.setNotes(teacherId, notes.trim());
    setNotesSaved(true);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <Link
        to="/admin/teachers"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft size={16} /> Back to teachers
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xl font-semibold text-brand-800">
            {teacher.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold">{teacher.name}</h2>
              <StatusBadge status={teacher.status} />
            </div>
            <p className="font-mono text-sm font-semibold text-brand-700">{teacher.regNo}</p>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <button
              onClick={() => setModal({ kind: "edit" })}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
            >
              <Pencil size={15} />
              Edit
            </button>
            <button
              onClick={() => setModal({ kind: "reset" })}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 sm:flex-none"
            >
              <KeyRound size={15} />
              Reset password
            </button>
            {active ? (
              <button
                onClick={() => setModal({ kind: "deactivate" })}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 px-3.5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 sm:flex-none"
              >
                <Power size={15} />
                Deactivate
              </button>
            ) : (
              <button
                onClick={() => teacherStore.setStatus(teacherId, "ACTIVE")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-green-300 px-3.5 py-2.5 text-sm font-semibold text-green-700 hover:bg-green-50 sm:flex-none"
              >
                <Power size={15} />
                Activate
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3 lg:items-start">
        <div className="space-y-5 sm:space-y-6 lg:col-span-2">
          <Card
            title="Classes taught"
            action={
              <button
                onClick={() => setModal({ kind: "addClass" })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                <Plus size={14} />
                Assign class
              </button>
            }
          >
            {teacher.classes.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">No classes assigned yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {teacher.classes.map((c) => {
                  const count = studentCount(c);
                  return (
                    <li key={c} className="flex items-center justify-between gap-3 py-3.5">
                      <div>
                        <p className="text-sm font-semibold">{c}</p>
                        <p className="text-xs text-slate-500">
                          {count} active {count === 1 ? "student" : "students"}
                        </p>
                      </div>
                      <button
                        onClick={() => setModal({ kind: "removeClass", course: c })}
                        aria-label={`Remove ${c}`}
                        title="Remove class"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {!active && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                This account is inactive, so the teacher cannot log in and these classes are not covered.
              </p>
            )}
          </Card>

          <Card title="Admin notes">
            <textarea
              rows={4}
              maxLength={500}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setNotesSaved(false);
              }}
              placeholder="Private notes, only admins can see this..."
              className={`${inputClass} resize-y`}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">{notesSaved ? "Saved" : `${notes.length}/500`}</span>
              <button
                onClick={saveNotes}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Save notes
              </button>
            </div>
          </Card>
        </div>

        <div className="space-y-5 sm:space-y-6">
          <Card title="Profile">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Phone" value={teacher.phone} />
              <InfoRow label="Classes" value={teacher.classes.length} />
              <InfoRow label="Joined" value={fmtDate(teacher.joined)} />
            </dl>
          </Card>

          <Card title="Account">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Username" value={teacher.regNo} />
              <InfoRow
                label="Last login"
                value={teacher.lastLogin ? fmtDateTime(teacher.lastLogin) : "Never logged in"}
              />
              <InfoRow label="Status" value={<StatusBadge status={teacher.status} />} />
            </dl>
          </Card>
        </div>
      </div>

      {modal?.kind === "edit" && (
        <Modal title="Edit teacher" onClose={() => setModal(null)}>
          <TeacherForm
            regNo={teacher.regNo}
            initial={{ name: teacher.name, phone: teacher.phone }}
            withPassword={false}
            withClasses={false}
            submitLabel="Save changes"
            onCancel={() => setModal(null)}
            onSave={(data) => {
              teacherStore.update(teacherId, data);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "reset" && (
        <Modal title="Reset password" onClose={() => setModal(null)}>
          <ResetPasswordForm
            name={teacher.name}
            regNo={teacher.regNo}
            onCancel={() => setModal(null)}
            onSave={(pw) => setModal({ kind: "credentials", password: pw })}
          />
        </Modal>
      )}

      {modal?.kind === "credentials" && (
        <Modal title="Password updated" onClose={() => setModal(null)}>
          <TeacherCredentials
            name={teacher.name}
            regNo={teacher.regNo}
            password={modal.password}
            onDone={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.kind === "deactivate" && (
        <Modal title="Deactivate teacher" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">{teacher.name}</span> will no longer be able to log in. Their records are kept, and you can activate them again later.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                teacherStore.setStatus(teacherId, "INACTIVE");
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Deactivate
            </button>
          </div>
        </Modal>
      )}

      {modal?.kind === "addClass" && (
        <Modal title="Assign class" onClose={() => setModal(null)}>
          <PickClassForm
            options={options}
            hint="The teacher can manage lessons for the classes assigned to them."
            submitLabel="Assign class"
            onCancel={() => setModal(null)}
            onSave={(course) => {
              teacherStore.assign(teacherId, course);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "removeClass" && (
        <Modal title="Remove class" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Remove <span className="font-semibold">{modal.course}</span> from {teacher.name}? They will no longer manage this class.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              onClick={() => setModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                teacherStore.unassign(teacherId, modal.course);
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Remove class
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
