import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  KeyRound,
  Power,
  Lock,
  Unlock,
  Check,
  RotateCcw,
  Plus,
  X,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import {
  inputClass,
  StatusBadge,
  StudentForm,
  ResetPasswordForm,
  CredentialsBox,
  type StudentFormValues,
} from "../../components/StudentParts";
import {
  CURRENT_MONTH,
  courseNames,
  fmtDate,
  fmtDateTime,
  methodLabels,
  money,
  outstandingItems,
  paidItems,
  studentStore,
  todayISO,
  useStudents,
  type PaidDetails,
  type PayMethod,
  type PaymentItem,
} from "../../data/studentStore";

type ModalState =
  | null
  | { kind: "edit" }
  | { kind: "reset" }
  | { kind: "deactivate" }
  | { kind: "pay"; course: string; month: string; amount: number }
  | { kind: "unpay"; course: string; month: string }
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

function paidDetail(p: PaymentItem) {
  const method = p.method ? methodLabels[p.method] : "-";
  return `Paid ${fmtDate(p.date)} · ${method}${p.reference ? ` · Ref ${p.reference}` : ""}`;
}

function PayForm({
  course,
  month,
  amount,
  onCancel,
  onSave,
}: {
  course: string;
  month: string;
  amount: number;
  onCancel: () => void;
  onSave: (d: PaidDetails) => void;
}) {
  const [amt, setAmt] = useState(String(amount));
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState<PayMethod>("CASH");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amt);
    if (!Number.isFinite(value) || value <= 0) return setError("Enter a valid amount.");
    if (!date) return setError("Please choose the payment date.");
    onSave({ amount: value, date, method, reference: reference.trim() });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Record the payment for <span className="font-semibold">{course}</span> ({month}).
      </p>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="pay-amount" className="mb-1.5 block text-sm font-medium">
          Amount (LKR)
        </label>
        <input
          id="pay-amount"
          inputMode="numeric"
          value={amt}
          onChange={(e) => setAmt(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="pay-date" className="mb-1.5 block text-sm font-medium">
          Payment date
        </label>
        <input
          id="pay-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="pay-method" className="mb-1.5 block text-sm font-medium">
          Payment method
        </label>
        <select
          id="pay-method"
          value={method}
          onChange={(e) => setMethod(e.target.value as PayMethod)}
          className={`${inputClass} bg-white`}
        >
          {(Object.keys(methodLabels) as PayMethod[]).map((m) => (
            <option key={m} value={m}>
              {methodLabels[m]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="pay-ref" className="mb-1.5 block text-sm font-medium">
          Reference number (optional)
        </label>
        <input
          id="pay-ref"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Mark as paid
        </button>
      </div>
    </form>
  );
}

function AddClassForm({
  options,
  onCancel,
  onSave,
}: {
  options: string[];
  onCancel: () => void;
  onSave: (course: string) => void;
}) {
  const [course, setCourse] = useState(options[0] ?? "");

  if (options.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600">This student is already in every class.</p>
        <div className="flex justify-end">
          <button
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="add-class" className="mb-1.5 block text-sm font-medium">
          Class
        </label>
        <select
          id="add-class"
          value={course}
          onChange={(e) => setCourse(e.target.value)}
          className={`${inputClass} bg-white`}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          The current month will be added as unpaid, so the class stays locked until it is paid.
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          onClick={() => onSave(course)}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Add class
        </button>
      </div>
    </div>
  );
}

export default function AdminStudentDetail() {
  const { id } = useParams();
  const students = useStudents();
  const student = students.find((s) => s.id === Number(id));

  const [modal, setModal] = useState<ModalState>(null);
  const [notes, setNotes] = useState(student?.notes ?? "");
  const [notesSaved, setNotesSaved] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  if (!student) {
    return (
      <div className="w-full space-y-4">
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to students
        </Link>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-semibold">Student not found</p>
          <p className="mt-1 text-sm text-slate-500">
            This is sample data, so students added earlier disappear when the page is refreshed.
          </p>
        </div>
      </div>
    );
  }

  const studentId = student.id;
  const active = student.status === "ACTIVE";
  const outstanding = outstandingItems(student);
  const owed = outstanding.reduce((sum, p) => sum + p.amount, 0);
  const history = paidItems(student);
  const notEnrolled = courseNames.filter((n) => !student.enrollments.some((e) => e.course === n));

  function saveNotes() {
    studentStore.setNotes(studentId, notes.trim());
    setNotesSaved(true);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <Link
        to="/admin/students"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft size={16} /> Back to students
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xl font-semibold text-brand-800">
            {student.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold">{student.name}</h2>
              <StatusBadge status={student.status} />
            </div>
            <p className="font-mono text-sm font-semibold text-brand-700">{student.regNo}</p>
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
                onClick={() => studentStore.setStatus(studentId, "ACTIVE")}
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
          <Card title="Payments">
            {outstanding.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
                <CheckCircle2 size={18} />
                {student.enrollments.length === 0
                  ? "No classes yet, so nothing to pay."
                  : "All fees are paid. Nothing is outstanding."}
              </div>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between rounded-lg bg-red-50 px-4 py-3">
                  <p className="text-sm font-medium text-red-800">
                    Outstanding ({outstanding.length} {outstanding.length === 1 ? "payment" : "payments"})
                  </p>
                  <p className="text-base font-semibold text-red-800">{money(owed)}</p>
                </div>
                <ul className="divide-y divide-slate-100">
                  {outstanding.map((p) => (
                    <li
                      key={p.course + p.month}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5"
                    >
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          {p.course}
                          <span className="font-normal text-slate-500">{p.month}</span>
                          {p.month === CURRENT_MONTH && (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                              This month
                            </span>
                          )}
                        </p>
                      </div>
                      <p className="text-sm font-medium">{money(p.amount)}</p>
                      <button
                        onClick={() =>
                          setModal({ kind: "pay", course: p.course, month: p.month, amount: p.amount })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-green-300 hover:bg-green-50 hover:text-green-700"
                      >
                        <Check size={14} />
                        Mark paid
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <button
              onClick={() => setShowHistory((s) => !s)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
              aria-expanded={showHistory}
            >
              <ChevronDown size={16} className={`transition ${showHistory ? "rotate-180" : ""}`} />
              {showHistory ? "Hide" : "Show"} payment history ({history.length})
            </button>

            {showHistory && (
              <div className="mt-2 border-t border-slate-100">
                {history.length === 0 ? (
                  <p className="py-4 text-sm text-slate-500">No payments recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {history.map((p) => (
                      <li
                        key={p.course + p.month}
                        className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5"
                      >
                        <div className="min-w-0 flex-1 basis-48">
                          <p className="text-sm font-semibold">
                            {p.course} <span className="font-normal text-slate-500">{p.month}</span>
                          </p>
                          <p className="text-xs text-slate-500">{paidDetail(p)}</p>
                        </div>
                        <p className="text-sm font-medium">{money(p.amount)}</p>
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                          Paid
                        </span>
                        <button
                          onClick={() => setModal({ kind: "unpay", course: p.course, month: p.month })}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <RotateCcw size={14} />
                          Mark unpaid
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Card>

          <Card
            title="Classes and access"
            action={
              <button
                onClick={() => setModal({ kind: "addClass" })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                <Plus size={14} />
                Add class
              </button>
            }
          >
            <p className="mb-2 text-sm text-slate-500">
              Each class opens month by month once that month is paid. Paid months stay open.
            </p>
            {student.enrollments.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">This student is not in any class yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {student.enrollments.map((e) => (
                  <li key={e.course} className="py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{e.course}</p>
                      <button
                        onClick={() => setModal({ kind: "removeClass", course: e.course })}
                        aria-label={`Remove ${e.course}`}
                        title="Remove class"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {e.payments.map((p) => {
                        const open = p.status === "PAID";
                        return (
                          <span
                            key={p.month}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                              open ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {open ? <Unlock size={14} /> : <Lock size={14} />}
                            {p.month.split(" ")[0]}
                          </span>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {!active && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                This account is inactive, so the student cannot log in even if months are paid.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-5 sm:space-y-6">
          <Card title="Profile">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Phone" value={student.phone} />
              <InfoRow label="Classes" value={student.enrollments.length} />
              <InfoRow label="Batch" value={student.batch} />
              <InfoRow label="Joined" value={fmtDate(student.joined)} />
              <InfoRow label="Guardian" value={student.guardianName} />
              <InfoRow label="Guardian phone" value={student.guardianPhone} />
            </dl>
          </Card>

          <Card title="Account">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="Created" value={fmtDate(student.joined)} />
              <InfoRow
                label="Last login"
                value={student.lastLogin ? fmtDateTime(student.lastLogin) : "Never logged in"}
              />
              <InfoRow label="Status" value={<StatusBadge status={student.status} />} />
            </dl>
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
      </div>

      {modal?.kind === "edit" && (
        <Modal title="Edit student" onClose={() => setModal(null)}>
          <StudentForm
            regNo={student.regNo}
            initial={{
              name: student.name,
              phone: student.phone,
              guardianName: student.guardianName,
              guardianPhone: student.guardianPhone,
            }}
            withPassword={false}
            withCourses={false}
            submitLabel="Save changes"
            onCancel={() => setModal(null)}
            onSave={(data: StudentFormValues) => {
              studentStore.update(studentId, data);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "reset" && (
        <Modal title="Reset password" onClose={() => setModal(null)}>
          <ResetPasswordForm
            name={student.name}
            regNo={student.regNo}
            onCancel={() => setModal(null)}
            onSave={(pw) => setModal({ kind: "credentials", password: pw })}
          />
        </Modal>
      )}

      {modal?.kind === "credentials" && (
        <Modal title="Password updated" onClose={() => setModal(null)}>
          <CredentialsBox
            name={student.name}
            regNo={student.regNo}
            password={modal.password}
            onDone={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.kind === "deactivate" && (
        <Modal title="Deactivate student" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">{student.name}</span> will no longer be able to log in. Their records are kept, and you can activate them again later.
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
                studentStore.setStatus(studentId, "INACTIVE");
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Deactivate
            </button>
          </div>
        </Modal>
      )}

      {modal?.kind === "pay" && (
        <Modal title="Mark as paid" onClose={() => setModal(null)}>
          <PayForm
            course={modal.course}
            month={modal.month}
            amount={modal.amount}
            onCancel={() => setModal(null)}
            onSave={(d) => {
              studentStore.markPaid(studentId, modal.course, modal.month, d);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "unpay" && (
        <Modal title="Mark as unpaid" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">
              {modal.course} ({modal.month})
            </span>{" "}
            will be locked again for {student.name}, and the payment details for it are removed.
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
                studentStore.markUnpaid(studentId, modal.course, modal.month);
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Mark unpaid
            </button>
          </div>
        </Modal>
      )}

      {modal?.kind === "addClass" && (
        <Modal title="Add class" onClose={() => setModal(null)}>
          <AddClassForm
            options={notEnrolled}
            onCancel={() => setModal(null)}
            onSave={(course) => {
              studentStore.enroll(studentId, course);
              setModal(null);
            }}
          />
        </Modal>
      )}

      {modal?.kind === "removeClass" && (
        <Modal title="Remove class" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            Remove <span className="font-semibold">{modal.course}</span> from {student.name}? They will lose access to this class, and its payment records are removed.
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
                studentStore.unenroll(studentId, modal.course);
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
