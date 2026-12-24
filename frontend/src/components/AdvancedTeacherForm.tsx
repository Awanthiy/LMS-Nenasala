import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Camera, Check, Copy, Eye, EyeOff, Hash, KeyRound, Phone, RefreshCw, User, type LucideIcon } from "lucide-react";
import { GRADES, courseNames } from "../data/studentStore";

export interface TeacherDraft {
  regNo: string;
  name: string;
  phone: string;
  classes: string[];
  grades: number[];
  photo?: string;
}

function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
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

export default function AdvancedTeacherForm({
  mode = "add",
  initial,
  suggestedRegNo,
  existingRegNos,
  submitLabel,
  onCancel,
  onSave,
}: {
  mode?: "add" | "edit";
  initial?: Partial<TeacherDraft>;
  suggestedRegNo: string;
  existingRegNos: string[];
  submitLabel: string;
  onCancel: () => void;
  // In edit mode the password is an empty string when it was not changed.
  onSave: (data: TeacherDraft, password: string) => void;
}) {
  const editing = mode === "edit";

  const [regNo, setRegNo] = useState(initial?.regNo ?? suggestedRegNo);
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [selected, setSelected] = useState<string[]>(initial?.classes ?? []);
  const [gradeList, setGradeList] = useState<number[]>(initial?.grades ?? []);
  const [photo, setPhoto] = useState(initial?.photo ?? "");
  const [changePassword, setChangePassword] = useState(false);
  const [password, setPassword] = useState(() => (editing ? "" : generatePassword()));
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const cleanRegNo = regNo.trim().toUpperCase();
  const askPassword = !editing || changePassword;

  function clear(key: string) {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  function toggle(course: string) {
    setSelected((rows) => (rows.includes(course) ? rows.filter((c) => c !== course) : [...rows, course]));
    clear("classes");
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

    if (!editing) {
      if (!cleanRegNo) next.regNo = "Enter a teacher ID.";
      else if (existingRegNos.some((r) => r.toUpperCase() === cleanRegNo)) next.regNo = "This teacher ID is already used.";
    }
    if (name.trim().length < 3) next.name = "Enter the full name (at least 3 characters).";
    if (!/^0\d{9}$/.test(phone.replace(/\s+/g, ""))) next.phone = "Enter a 10 digit phone number, like 0771234567.";
    if (selected.length === 0) next.classes = "Choose at least one class.";
    if (gradeList.length === 0) next.grades = "Choose at least one grade.";
    if (askPassword && password.length < 8) next.password = "The password must be at least 8 characters.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    onSave(
      { regNo: cleanRegNo, name: name.trim(), phone: phone.replace(/\s+/g, ""), classes: selected, grades: gradeList, photo: photo || undefined },
      askPassword ? password : ""
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      {/* Left: details + classes */}
      <div className="space-y-6">
        <Card
          title="Teacher details"
          hint={editing ? "Change the photo, name, phone and classes." : "The teacher signs in with the teacher ID and the password."}
        >
          <div className="mb-5 flex items-center gap-4">
            {photo ? (
              <img src={photo} alt="Teacher photo preview" className="h-20 w-20 rounded-full object-cover ring-1 ring-slate-200" />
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
              <Field
                id="at-regno"
                label="Teacher ID"
                icon={Hash}
                error={errors.regNo}
                hint={
                  editing ? (
                    "The teacher ID is the username, so it cannot be changed."
                  ) : cleanRegNo !== suggestedRegNo ? (
                    <>
                      The teacher signs in with this.{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setRegNo(suggestedRegNo);
                          clear("regNo");
                        }}
                        className="font-medium text-brand-700 hover:underline"
                      >
                        Use {suggestedRegNo}
                      </button>
                    </>
                  ) : (
                    "The teacher signs in with this. You can change it."
                  )
                }
              >
                <input
                  id="at-regno"
                  value={regNo}
                  readOnly={editing}
                  onChange={(e) => {
                    setRegNo(e.target.value.toUpperCase());
                    clear("regNo");
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  className={`${inputClass(errors.regNo)} font-mono ${editing ? "bg-slate-50 text-slate-600" : ""}`}
                />
              </Field>
            </div>
            <Field id="at-name" label="Full name" icon={User} error={errors.name}>
              <input
                id="at-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clear("name");
                }}
                placeholder="e.g. Nuwan Perera"
                autoFocus={!editing}
                className={inputClass(errors.name)}
              />
            </Field>
            <Field id="at-phone" label="Phone" icon={Phone} error={errors.phone}>
              <input
                id="at-phone"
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
          </div>
        </Card>

        <Card
          title="Classes"
          hint={selected.length === 0 ? "Choose the classes this teacher will teach." : `${selected.length} selected`}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {courseNames.map((c) => {
              const on = selected.includes(c);
              return (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggle(c)}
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
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{c}</span>
                </button>
              );
            })}
          </div>
          {errors.classes && (
            <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
              {errors.classes}
            </p>
          )}
        </Card>
        <Card title="Grades" hint="Choose the grades this teacher will teach.">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setGradeList(gradeList.length === GRADES.length ? [] : [...GRADES]); clear("grades"); }}
              className="rounded-lg border border-brand-400 px-4 py-2 text-sm font-semibold text-brand-700">
              All grades
            </button>
            {GRADES.map((g) => {
              const on = gradeList.includes(g);
              return (
                <button type="button" key={g} aria-pressed={on}
                  onClick={() => { setGradeList(on ? gradeList.filter((x) => x !== g) : [...gradeList, g].sort((a, b) => a - b)); clear("grades"); }}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium ${on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-700"}`}>
                  Grade {g}
                </button>
              );
            })}
          </div>
          {errors.grades && <p role="alert" className="mt-3 text-xs font-medium text-rose-600">{errors.grades}</p>}
        </Card>
      </div>

      {/* Right: login + summary */}
      <aside className="space-y-6 lg:sticky lg:top-24">
        <Card
          title="Login"
          hint={editing ? "Leave the password alone to keep the current one." : "You will see this password only once after saving."}
        >
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Username</p>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                <span className="font-mono text-sm font-semibold text-brand-800">{cleanRegNo || "-"}</span>
              </div>
            </div>

            {editing && !changePassword ? (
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
                <label htmlFor="at-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  {editing ? "New password" : "Password"}
                </label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <input
                      id="at-password"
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
                {editing && (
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
                )}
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
              <p className="truncate text-sm font-semibold text-slate-900">{name.trim() || "New teacher"}</p>
              <p className="truncate font-mono text-xs text-slate-500">{cleanRegNo || "-"}</p>
            </div>
          </div>

          {selected.length === 0 ? (
            <p className="border-t border-slate-100 pt-3 text-sm text-slate-500">No classes selected yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
              {selected.map((c) => (
                <li key={c} className="py-2 text-slate-700">
                  {c}
                </li>
              ))}
            </ul>
          )}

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
