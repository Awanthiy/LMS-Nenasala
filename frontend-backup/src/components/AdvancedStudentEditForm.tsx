import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  Camera,
  Check,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  KeyRound,
  Phone,
  RefreshCw,
  User,
  type LucideIcon,
} from "lucide-react";
import { GRADES } from "../data/studentStore";

export interface StudentEditDraft {
  name: string;
  phone: string;
  grade: number;
  guardianName: string;
  guardianPhone: string;
  photo?: string;
}

function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function phoneOk(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 12;
}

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
        <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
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

export default function AdvancedStudentEditForm({
  regNo,
  initial,
  classes,
  submitLabel,
  onCancel,
  onSave,
}: {
  regNo: string;
  initial: StudentEditDraft;
  classes: string[];
  submitLabel: string;
  onCancel: () => void;
  // The password is an empty string when it was not changed.
  onSave: (data: StudentEditDraft, password: string) => void;
}) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [grade, setGrade] = useState<number>(initial.grade);
  const [guardianName, setGuardianName] = useState(initial.guardianName);
  const [guardianPhone, setGuardianPhone] = useState(initial.guardianPhone);
  const [photo, setPhoto] = useState(initial.photo ?? "");
  const [changePassword, setChangePassword] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function clear(key: string) {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setErrors((r) => ({ ...r, photo: "Please choose a photo (JPG or PNG)." }));
    if (file.size > 3 * 1024 * 1024) return setErrors((r) => ({ ...r, photo: "This photo is bigger than 3 MB." }));
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      clear("photo");
    };
    reader.readAsDataURL(file);
  }

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  function startPasswordChange() {
    setPassword(generatePassword());
    setShowPassword(true);
    setChangePassword(true);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};

    if (name.trim().length < 3) next.name = "Enter the full name (at least 3 characters).";
    if (!phoneOk(phone)) next.phone = "Enter a valid phone number, like 0771234567.";
    if (guardianName.trim().length < 3) next.guardianName = "Enter the guardian's name (at least 3 characters).";
    if (!phoneOk(guardianPhone)) next.guardianPhone = "Enter a valid phone number, like 0771234567.";
    if (changePassword && password.length < 8) next.password = "The password must be at least 8 characters.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    onSave(
      {
        name: name.trim(),
        phone: phone.replace(/\s+/g, ""),
        grade,
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.replace(/\s+/g, ""),
        photo: photo || undefined,
      },
      changePassword ? password : ""
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      {/* Left: student + guardian */}
      <div className="space-y-6">
        <Card title="Student details" hint="Change the photo, name, phone or grade.">
          <div className="mb-5 flex items-center gap-4">
            {photo ? (
              <img src={photo} alt="Student photo preview" className="h-20 w-20 rounded-full object-cover ring-1 ring-slate-200" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <User size={30} />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
                  <Camera size={15} />
                  {photo ? "Change photo" : "Upload photo"}
                  <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
                </label>
                {photo && (
                  <button type="button" onClick={() => setPhoto("")} className="text-sm font-medium text-slate-500 hover:text-rose-700 hover:underline">
                    Remove
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Optional. JPG or PNG, up to 3 MB.</p>
              {errors.photo && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                  {errors.photo}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Field id="es-regno" label="Registration number" icon={Hash} hint="This is the username, so it cannot be changed.">
                <input
                  id="es-regno"
                  value={regNo}
                  readOnly
                  className={`${inputClass()} bg-slate-50 font-mono text-slate-600`}
                />
              </Field>
            </div>
            <Field id="es-name" label="Full name" icon={User} error={errors.name}>
              <input
                id="es-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clear("name");
                }}
                className={inputClass(errors.name)}
              />
            </Field>
            <Field id="es-phone" label="Student phone" icon={Phone} error={errors.phone}>
              <input
                id="es-phone"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clear("phone");
                }}
                placeholder="0771234567"
                className={inputClass(errors.phone)}
              />
            </Field>
            <Field id="es-grade" label="Grade" icon={GraduationCap}>
              <select
                id="es-grade"
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className={`${inputClass()} appearance-none`}
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    Grade {g}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card title="Parent or guardian" hint="We contact them about fees and attendance.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field id="es-gname" label="Name" icon={User} error={errors.guardianName}>
              <input
                id="es-gname"
                value={guardianName}
                onChange={(e) => {
                  setGuardianName(e.target.value);
                  clear("guardianName");
                }}
                className={inputClass(errors.guardianName)}
              />
            </Field>
            <Field id="es-gphone" label="Phone" icon={Phone} error={errors.guardianPhone}>
              <input
                id="es-gphone"
                inputMode="tel"
                value={guardianPhone}
                onChange={(e) => {
                  setGuardianPhone(e.target.value);
                  clear("guardianPhone");
                }}
                placeholder="0771234567"
                className={inputClass(errors.guardianPhone)}
              />
            </Field>
          </div>
        </Card>
      </div>

      {/* Right: login + summary */}
      <aside className="space-y-6 lg:sticky lg:top-24">
        <Card title="Login" hint="Leave the password alone to keep the current one.">
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Username</p>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                <span className="font-mono text-sm font-semibold text-brand-800">{regNo}</span>
              </div>
            </div>

            {!changePassword ? (
              <button
                type="button"
                onClick={startPasswordChange}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                <KeyRound size={15} />
                Set a new password
              </button>
            ) : (
              <div>
                <label htmlFor="es-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  New password
                </label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <input
                      id="es-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clear("password");
                      }}
                      autoComplete="off"
                      className={`${inputClass(errors.password)} pl-3 pr-10 font-mono tracking-wide`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generatePassword());
                      clear("password");
                    }}
                    title="Generate a new password"
                    aria-label="Generate a new password"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
                  >
                    <RefreshCw size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={copyPassword}
                    title="Copy password"
                    aria-label="Copy password"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
                  >
                    {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                    {errors.password}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setChangePassword(false);
                    setPassword("");
                    clear("password");
                  }}
                  className="mt-2 text-xs font-medium text-slate-500 hover:underline"
                >
                  Keep the current password
                </button>
              </div>
            )}
          </div>
        </Card>

        <Card title="Summary">
          <div className="mb-4 flex items-center gap-3">
            {photo ? (
              <img src={photo} alt="" className="h-12 w-12 rounded-full object-cover ring-1 ring-slate-200" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-base font-semibold text-brand-800">
                {name.trim() ? name.trim().charAt(0).toUpperCase() : "?"}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{name.trim() || "Student"}</p>
              <p className="truncate font-mono text-xs text-slate-500">
                {regNo} &middot; Grade {grade}
              </p>
            </div>
          </div>

          {classes.length === 0 ? (
            <p className="border-t border-slate-100 pt-3 text-sm text-slate-500">Not in any class yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
              {classes.map((c) => (
                <li key={c} className="py-2 text-slate-700">
                  {c}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Classes and payments are managed on the student&apos;s profile page, because they change the fees.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
            >
              {submitLabel}
            </button>
            <button
              type="button"
              onClick={onCancel}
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
