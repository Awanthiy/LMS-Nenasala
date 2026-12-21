import { useState, type FormEvent } from "react";
import { Wand2, Copy, Check, ShieldCheck } from "lucide-react";
import { generatePassword, validatePassword } from "../utils/password";
import { courses, money, type Status, type StudentInput } from "../data/studentStore";

export const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

export type StudentFormValues = StudentInput & { courses: string[] };

export function StatusBadge({ status }: { status: Status }) {
  return status === "ACTIVE" ? (
    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Active</span>
  ) : (
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Inactive</span>
  );
}

export function PaymentBadge({ unpaid, total, active }: { unpaid: number; total: number; active: boolean }) {
  if (!active || total === 0) return <span className="text-xs text-slate-400">-</span>;
  if (unpaid === 0) {
    return <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Paid</span>;
  }
  return (
    <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
      Unpaid{total > 1 ? ` ${unpaid}/${total}` : ""}
    </span>
  );
}

export function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="pw" className="mb-1.5 block text-sm font-medium">
        Password
      </label>
      <div className="flex gap-2">
        <input
          id="pw"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          placeholder="At least 6 characters"
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => onChange(generatePassword())}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Wand2 size={15} />
          Generate
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">You will see this password only once after saving.</p>
    </div>
  );
}

export function StudentForm({
  regNo,
  initial,
  withPassword,
  withCourses,
  submitLabel,
  onCancel,
  onSave,
}: {
  regNo: string;
  initial?: StudentInput;
  withPassword: boolean;
  withCourses: boolean;
  submitLabel: string;
  onCancel: () => void;
  onSave: (data: StudentFormValues, password: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [guardianName, setGuardianName] = useState(initial?.guardianName ?? "");
  const [guardianPhone, setGuardianPhone] = useState(initial?.guardianPhone ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function toggle(course: string) {
    setSelected((prev) => (prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course]));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const cleanPhone = phone.replace(/\s/g, "");
    const cleanGuardianPhone = guardianPhone.replace(/\s/g, "");

    if (name.trim().length < 2) return setError("Please enter the student's name.");
    if (!/^0\d{9}$/.test(cleanPhone)) return setError("Student phone must be 10 digits, like 0771234567.");
    if (guardianName.trim().length < 2) return setError("Please enter the parent or guardian's name.");
    if (!/^0\d{9}$/.test(cleanGuardianPhone)) return setError("Guardian phone must be 10 digits, like 0771234567.");
    if (withCourses && selected.length === 0) return setError("Please select at least one class.");

    if (withPassword) {
      const pwError = validatePassword(password, regNo);
      if (pwError) return setError(pwError);
    }

    onSave(
      {
        name: name.trim(),
        phone: cleanPhone,
        guardianName: guardianName.trim(),
        guardianPhone: cleanGuardianPhone,
        courses: selected,
      },
      withPassword ? password : ""
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Username (registration number)</label>
        <input value={regNo} readOnly className={`${inputClass} bg-slate-50 text-slate-600`} />
      </div>
      <div>
        <label htmlFor="sf-name" className="mb-1.5 block text-sm font-medium">
          Full name
        </label>
        <input id="sf-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="sf-phone" className="mb-1.5 block text-sm font-medium">
          Student phone
        </label>
        <input
          id="sf-phone"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0771234567"
          className={inputClass}
        />
      </div>

      {withCourses && (
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium">Classes</legend>
          <div className="grid gap-2">
            {courses.map((c) => {
              const on = selected.includes(c.name);
              return (
                <label
                  key={c.name}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                    on ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(c.name)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <span className="flex-1 font-medium">{c.name}</span>
                  <span className="text-xs text-slate-500">{money(c.fee)} / month</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="space-y-4 rounded-xl border border-slate-200 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Parent or guardian</p>
        <div>
          <label htmlFor="sf-gname" className="mb-1.5 block text-sm font-medium">
            Name
          </label>
          <input
            id="sf-gname"
            value={guardianName}
            onChange={(e) => setGuardianName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sf-gphone" className="mb-1.5 block text-sm font-medium">
            Phone
          </label>
          <input
            id="sf-gphone"
            inputMode="tel"
            value={guardianPhone}
            onChange={(e) => setGuardianPhone(e.target.value)}
            placeholder="0771234567"
            className={inputClass}
          />
        </div>
      </div>

      {withPassword && <PasswordField value={password} onChange={setPassword} />}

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
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export function ResetPasswordForm({
  name,
  regNo,
  onCancel,
  onSave,
}: {
  name: string;
  regNo: string;
  onCancel: () => void;
  onSave: (password: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const pwError = validatePassword(password, regNo);
    if (pwError) return setError(pwError);
    onSave(password);
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Set a new password for <span className="font-semibold">{name}</span> ({regNo}).
      </p>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <PasswordField value={password} onChange={setPassword} />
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
          Save password
        </button>
      </div>
    </form>
  );
}

export function CredentialsBox({
  name,
  regNo,
  password,
  onDone,
}: {
  name: string;
  regNo: string;
  password: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Username: ${regNo}\nPassword: ${password}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        This password will not be shown again. Write it down or copy it now.
      </div>
      <dl className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Student</dt>
          <dd className="font-medium">{name}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Username</dt>
          <dd className="font-mono font-semibold">{regNo}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Password</dt>
          <dd className="font-mono font-semibold">{password}</dd>
        </div>
      </dl>
      <div className="flex justify-end gap-2">
        <button
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          onClick={onDone}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          I have noted it
        </button>
      </div>
    </div>
  );
}
