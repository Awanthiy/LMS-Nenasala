import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  Camera,
  Check,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Phone,
  RefreshCw,
  User,
  type LucideIcon,
} from "lucide-react";
import { generatePassword, validatePassword } from "../utils/password";
import { GRADES, courses as courseList, money, studentStore } from "../data/studentStore";
import type { StudentFormValues } from "./StudentParts";

type FieldName = "regNo" | "name" | "phone" | "guardianName" | "guardianPhone" | "classes" | "password";
type Errors = Partial<Record<FieldName, string>>;

const PHONE_RE = /^0\d{9}$/;
const REG_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/]{2,29}$/;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_MB = 5;

// Crops the picture to a centred square and shrinks it, so it stays small.
function resizeToSquare(file: File, size = 400): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas is not available."));
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file could not be read as an image."));
    };
    img.src = url;
  });
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
      <div className="p-5">{children}</div>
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
        <Icon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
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

const inputClass = (error?: string) =>
  `h-11 w-full rounded-lg border bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
    error
      ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
      : "border-slate-200 hover:border-slate-300 focus:border-brand-400 focus:ring-brand-100"
  }`;

export default function AdvancedStudentForm({
  suggestedRegNo,
  submitLabel = "Create student",
  onCancel,
  onSave,
}: {
  suggestedRegNo: string;
  submitLabel?: string;
  onCancel: () => void;
  onSave: (data: StudentFormValues, password: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [regNo, setRegNo] = useState(suggestedRegNo);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [grade, setGrade] = useState<number>(GRADES[2] ?? 8);
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [password, setPassword] = useState(() => generatePassword());
  const [showPassword, setShowPassword] = useState(true);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const chosen = courseList.filter((c) => selected.includes(c.name));
  const monthlyTotal = chosen.reduce((sum, c) => sum + c.fee, 0);
  const cleanRegNo = regNo.trim();

  function toggle(course: string) {
    setSelected((prev) => (prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course]));
    setErrors((e) => ({ ...e, classes: undefined }));
  }

  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError("Please choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoError(`The image must be smaller than ${MAX_PHOTO_MB} MB.`);
      return;
    }
    try {
      setPhoto(await resizeToSquare(file));
      setPhotoError("");
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Could not use this image.");
    }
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

  function validate(): Errors {
    const e: Errors = {};
    if (!REG_RE.test(cleanRegNo)) e.regNo = "Use 3 to 30 letters, numbers or dashes, with no spaces.";
    else if (studentStore.regNoTaken(cleanRegNo)) e.regNo = "This registration number is already used.";
    if (name.trim().length < 2) e.name = "Please enter the student's name.";
    if (!PHONE_RE.test(phone.replace(/\s/g, ""))) e.phone = "Phone must be 10 digits, like 0771234567.";
    if (guardianName.trim().length < 2) e.guardianName = "Please enter the parent or guardian's name.";
    if (!PHONE_RE.test(guardianPhone.replace(/\s/g, ""))) e.guardianPhone = "Phone must be 10 digits, like 0771234567.";
    if (selected.length === 0) e.classes = "Select at least one class.";
    const pwError = validatePassword(password, cleanRegNo);
    if (pwError) e.password = pwError;
    return e;
  }

  function submit(ev: FormEvent) {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    onSave(
      {
        regNo: cleanRegNo,
        photo,
        name: name.trim(),
        phone: phone.replace(/\s/g, ""),
        grade,
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.replace(/\s/g, ""),
        courses: selected,
      },
      password
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Left: details */}
      <div className="space-y-6">
        {errorCount > 0 && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorCount === 1 ? "Please fix the highlighted field." : `Please fix the ${errorCount} highlighted fields.`}
          </div>
        )}

        <Card title="Student details" hint="Basic information about the student.">
          <div className="flex flex-col gap-6 sm:flex-row">
            {/* Photo */}
            <div className="flex shrink-0 flex-col items-center gap-2.5 sm:w-36">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label={photo ? "Change photo" : "Upload photo"}
                className={`flex h-28 w-28 items-center justify-center overflow-hidden rounded-full transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
                  photo
                    ? "ring-2 ring-slate-200 hover:ring-brand-300"
                    : "border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600"
                }`}
              >
                {photo ? (
                  <img src={photo} alt="Student preview" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1">
                    <Camera size={22} />
                    <span className="text-xs font-medium">Add photo</span>
                  </span>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept={PHOTO_TYPES.join(",")}
                onChange={pickPhoto}
                className="hidden"
                aria-label="Student photo"
              />
              {photo ? (
                <div className="flex items-center gap-3 text-xs font-medium">
                  <button type="button" onClick={() => fileRef.current?.click()} className="text-brand-700 hover:underline">
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto(undefined);
                      setPhotoError("");
                    }}
                    className="text-slate-500 hover:text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <p className="text-center text-xs text-slate-400">JPG, PNG or WebP, up to {MAX_PHOTO_MB} MB</p>
              )}
              {photoError && (
                <p role="alert" className="text-center text-xs font-medium text-rose-600">
                  {photoError}
                </p>
              )}
            </div>

            {/* Fields */}
            <div className="grid flex-1 content-start gap-4 md:grid-cols-2">
              <Field
                id="as-regno"
                label="Registration number"
                icon={Hash}
                error={errors.regNo}
                hint={
                  cleanRegNo !== suggestedRegNo ? (
                    <>
                      The student signs in with this.{" "}
                      <button
                        type="button"
                        onClick={() => setRegNo(suggestedRegNo)}
                        className="font-medium text-brand-700 hover:underline"
                      >
                        Use {suggestedRegNo}
                      </button>
                    </>
                  ) : (
                    "The student signs in with this. You can change it."
                  )
                }
              >
                <input
                  id="as-regno"
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value.toUpperCase())}
                  autoComplete="off"
                  spellCheck={false}
                  className={`${inputClass(errors.regNo)} font-mono`}
                />
              </Field>
              <Field id="as-name" label="Full name" icon={User} error={errors.name}>
                <input
                  id="as-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Kavindu Perera"
                  autoFocus
                  className={inputClass(errors.name)}
                />
              </Field>
              <Field id="as-phone" label="Student phone" icon={Phone} error={errors.phone}>
                <input
                  id="as-phone"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0771234567"
                  className={inputClass(errors.phone)}
                />
              </Field>
              <Field id="as-grade" label="Grade" icon={GraduationCap}>
                <select
                  id="as-grade"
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
          </div>
        </Card>

        <Card title="Parent or guardian" hint="We contact them about fees and attendance.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field id="as-gname" label="Name" icon={User} error={errors.guardianName}>
              <input
                id="as-gname"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="e.g. Sunil Perera"
                className={inputClass(errors.guardianName)}
              />
            </Field>
            <Field id="as-gphone" label="Phone" icon={Phone} error={errors.guardianPhone}>
              <input
                id="as-gphone"
                inputMode="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="0771234567"
                className={inputClass(errors.guardianPhone)}
              />
            </Field>
          </div>
        </Card>

        <Card
          title="Classes"
          hint={selected.length === 0 ? "Choose the classes this student will join." : `${selected.length} selected`}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {courseList.map((c) => {
              const on = selected.includes(c.name);
              return (
                <button
                  type="button"
                  key={c.name}
                  onClick={() => toggle(c.name)}
                  aria-pressed={on}
                  className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
                    on
                      ? "border-brand-400 bg-brand-50"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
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
                    <span className="block truncate text-sm font-medium text-slate-900">{c.name}</span>
                    <span className="block text-xs text-slate-500">{money(c.fee)} / month</span>
                  </span>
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
      </div>

      {/* Right: login + summary */}
      <aside className="space-y-6 lg:sticky lg:top-24">
        <Card title="Login" hint="You will see this password only once after saving.">
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Username</p>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                <span className="font-mono text-sm font-semibold text-brand-800">{cleanRegNo || "-"}</span>
              </div>
            </div>

            <div>
              <label htmlFor="as-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <input
                    id="as-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                  onClick={() => setPassword(generatePassword())}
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
            </div>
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
              <p className="truncate text-sm font-semibold text-slate-900">{name.trim() || "New student"}</p>
              <p className="truncate font-mono text-xs text-slate-500">{cleanRegNo || "-"}</p>
            </div>
          </div>

          {chosen.length === 0 ? (
            <p className="border-t border-slate-100 pt-3 text-sm text-slate-500">No classes selected yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
              {chosen.map((c) => (
                <li key={c.name} className="flex items-center justify-between py-2">
                  <span className="text-slate-700">{c.name}</span>
                  <span className="tabular-nums text-slate-600">{money(c.fee)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
            <span className="font-medium text-slate-600">Monthly fee</span>
            <span className="text-base font-semibold tabular-nums text-slate-900">{money(monthlyTotal)}</span>
          </div>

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
