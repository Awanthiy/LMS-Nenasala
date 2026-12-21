import { useState, type FormEvent } from "react";
import { Copy, Check, ShieldCheck } from "lucide-react";
import { validatePassword } from "../utils/password";
import { courseNames } from "../data/studentStore";
import type { TeacherInput } from "../data/teacherStore";
import { inputClass, PasswordField } from "./StudentParts";

export type TeacherFormValues = TeacherInput & { classes: string[] };

export function TeacherForm({
  regNo,
  initial,
  withPassword,
  withClasses,
  submitLabel,
  onCancel,
  onSave,
}: {
  regNo: string;
  initial?: TeacherInput;
  withPassword: boolean;
  withClasses: boolean;
  submitLabel: string;
  onCancel: () => void;
  onSave: (data: TeacherFormValues, password: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function toggle(course: string) {
    setSelected((prev) => (prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course]));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const cleanPhone = phone.replace(/\s/g, "");

    if (name.trim().length < 2) return setError("Please enter the teacher's name.");
    if (!/^0\d{9}$/.test(cleanPhone)) return setError("Phone must be 10 digits, like 0771234567.");

    if (withPassword) {
      const pwError = validatePassword(password, regNo);
      if (pwError) return setError(pwError);
    }

    onSave({ name: name.trim(), phone: cleanPhone, classes: selected }, withPassword ? password : "");
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Username (teacher ID)</label>
        <input value={regNo} readOnly className={`${inputClass} bg-slate-50 text-slate-600`} />
      </div>
      <div>
        <label htmlFor="tf-name" className="mb-1.5 block text-sm font-medium">
          Full name
        </label>
        <input id="tf-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="tf-phone" className="mb-1.5 block text-sm font-medium">
          Phone
        </label>
        <input
          id="tf-phone"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0771234567"
          className={inputClass}
        />
      </div>

      {withClasses && (
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium">Classes taught (optional)</legend>
          <div className="grid gap-2">
            {courseNames.map((c) => {
              const on = selected.includes(c);
              return (
                <label
                  key={c}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                    on ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(c)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <span className="font-medium">{c}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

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

export function TeacherCredentials({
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
          <dt className="text-slate-500">Teacher</dt>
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
