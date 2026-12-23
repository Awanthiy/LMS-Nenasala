import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  Camera,
  Trash2,
  UserRound,
  KeyRound,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { changePasswordRequest } from "../../api/auth.api";
import { saveProfileToServer } from "../../api/profile.api";

// The profile is saved on the server. This device keeps a copy so the page opens fast.
const IS_SAMPLE_DATA = false;
const STORAGE_KEY = "office-profile";
const MAX_PHOTO_MB = 2;

interface Profile {
  name: string;
  email: string;
  phone: string;
  nic: string;
  address: string;
  photo: string;
}

const emptyProfile: Profile = { name: "", email: "", phone: "", nic: "", address: "", photo: "" };

function loadProfile(): Partial<Profile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<Profile>) : {};
  } catch {
    return {};
  }
}

function saveProfile(p: Profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    void saveProfileToServer(p);
  } catch {
    /* storage full or blocked: ignore */
  }
}

type Msg = { kind: "ok" | "error"; text: string } | null;

function Banner({ msg, onClose }: { msg: Msg; onClose: () => void }) {
  if (!msg) return null;
  const ok = msg.kind === "ok";
  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ${
        ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"
      }`}
    >
      {ok ? <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> : <AlertTriangle size={17} className="mt-0.5 shrink-0" />}
      <span className="flex-1">{msg.text}</span>
      <button onClick={onClose} aria-label="Dismiss" className="shrink-0 opacity-70 hover:opacity-100">
        <X size={16} />
      </button>
    </div>
  );
}

function Section({
  icon,
  title,
  hint,
  children,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {hint && <p className="text-sm text-slate-500">{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const inputClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 read-only:bg-slate-50 read-only:text-slate-500 read-only:hover:border-slate-200";

function Field({
  label,
  id,
  value,
  onChange,
  type = "text",
  placeholder,
  readOnly,
  autoComplete,
}: {
  label: string;
  id: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  placeholder?: string;
  readOnly?: boolean;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange?.(e.target.value)}
        className={inputClass}
      />
    </div>
  );
}

function PasswordField({
  label,
  id,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} pr-10`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

export default function OfficeSettings() {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const stored = loadProfile();
  const [saved, setSaved] = useState<Profile>({
    ...emptyProfile,
    ...stored,
    name: stored.name ?? user?.name ?? "",
  });
  const [form, setForm] = useState<Profile>(saved);
  const [photoMsg, setPhotoMsg] = useState<Msg>(null);
  const [detailsMsg, setDetailsMsg] = useState<Msg>(null);
  const [pwMsg, setPwMsg] = useState<Msg>(null);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const dirty =
    form.name !== saved.name ||
    form.email !== saved.email ||
    form.phone !== saved.phone ||
    form.nic !== saved.nic ||
    form.address !== saved.address;

  function set<K extends keyof Profile>(key: K, value: Profile[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function applyPhoto(photo: string) {
    // The photo is saved straight away. Other details wait for "Save changes".
    const nextSaved = { ...saved, photo };
    setSaved(nextSaved);
    setForm((f) => ({ ...f, photo }));
    saveProfile(nextSaved);
  }

  function onPickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoMsg(null);

    if (!file.type.startsWith("image/")) {
      setPhotoMsg({ kind: "error", text: "Please choose an image file (JPG, PNG or WebP)." });
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoMsg({ kind: "error", text: `The image is too large. Maximum size is ${MAX_PHOTO_MB} MB.` });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      applyPhoto(String(reader.result));
      setPhotoMsg({ kind: "ok", text: "Profile photo updated." });
    };
    reader.onerror = () => setPhotoMsg({ kind: "error", text: "Could not read that image. Try another one." });
    reader.readAsDataURL(file);
  }

  function removePhoto() {
    applyPhoto("");
    setPhotoMsg({ kind: "ok", text: "Profile photo removed." });
  }

  function onSaveDetails(e: FormEvent) {
    e.preventDefault();
    setDetailsMsg(null);

    if (!form.name.trim()) {
      setDetailsMsg({ kind: "error", text: "Full name is required." });
      return;
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setDetailsMsg({ kind: "error", text: "Please enter a valid email address." });
      return;
    }

    const clean: Profile = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      nic: form.nic.trim(),
      address: form.address.trim(),
    };
    setSaved(clean);
    setForm(clean);
    saveProfile(clean);
    setDetailsMsg({ kind: "ok", text: "Details saved." });
  }

  function onChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);

    if (!current) return setPwMsg({ kind: "error", text: "Enter your current password." });
    if (next.length < 8) return setPwMsg({ kind: "error", text: "New password must be at least 8 characters." });
    if (next === current) return setPwMsg({ kind: "error", text: "New password must be different from the current one." });
    if (next !== confirm) return setPwMsg({ kind: "error", text: "New password and confirmation do not match." });

    if (user) {
      changePasswordRequest(user.id, current, next)
        .then(() => setPwMsg({ kind: "ok", text: "Password changed." }))
        .catch((error: Error) => setPwMsg({ kind: "error", text: error.message }));
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setPwMsg({ kind: "ok", text: "Changing your password..." });
  }

  const initial = (form.name || user?.name || "O").charAt(0).toUpperCase();

  return (
    <div className="w-full space-y-6">
      <header>
        <div className="flex items-center gap-2.5">
          <h1 className="sr-only">Settings</h1>
          {IS_SAMPLE_DATA && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
              Sample data
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-500">Manage your profile photo, personal details and password.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
        {/* Left: profile photo */}
        <aside className="space-y-3 lg:sticky lg:top-24">
          <section className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-6">
            <div className="relative mx-auto h-28 w-28">
              {saved.photo ? (
                <img
                  src={saved.photo}
                  alt="Profile"
                  className="h-28 w-28 rounded-full object-cover ring-4 ring-white shadow-md"
                />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-brand-100 text-4xl font-semibold text-brand-700 ring-4 ring-white shadow-md">
                  {initial}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change photo"
                className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-white shadow-md transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
              >
                <Camera size={16} />
              </button>
            </div>

            <input ref={fileRef} type="file" accept="image/*" onChange={onPickPhoto} className="hidden" />

            <p className="mt-4 truncate text-base font-semibold text-slate-900">{saved.name || user?.name}</p>
            <p className="truncate text-sm text-slate-500">@{user?.username}</p>
            <span className="mt-2 inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
              Office Staff
            </span>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Camera size={15} />
                {saved.photo ? "Change" : "Upload"}
              </button>
              {saved.photo && (
                <button
                  type="button"
                  onClick={removePhoto}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 transition hover:border-rose-200 hover:bg-rose-50"
                >
                  <Trash2 size={15} />
                  Remove
                </button>
              )}
            </div>
            <p className="mt-3 text-xs text-slate-400">JPG, PNG or WebP. Max {MAX_PHOTO_MB} MB.</p>
          </section>

          <Banner msg={photoMsg} onClose={() => setPhotoMsg(null)} />
        </aside>

        {/* Right: details + password */}
        <div className="space-y-6">
          <Section icon={<UserRound size={18} />} title="Personal details" hint="Your contact information.">
            <form onSubmit={onSaveDetails} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" id="name" value={form.name} onChange={(v) => set("name", v)} autoComplete="name" />
                <Field label="Username" id="username" value={user?.username ?? ""} readOnly />
                <Field
                  label="Email"
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(v) => set("email", v)}
                  placeholder="name@example.com"
                  autoComplete="email"
                />
                <Field
                  label="Phone"
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(v) => set("phone", v)}
                  placeholder="07X XXX XXXX"
                  autoComplete="tel"
                />
                <Field label="NIC number" id="nic" value={form.nic} onChange={(v) => set("nic", v)} placeholder="e.g. 200012345678" />
                <Field label="Role" id="role" value="Office Staff" readOnly />
                <div className="sm:col-span-2">
                  <Field
                    label="Address"
                    id="address"
                    value={form.address}
                    onChange={(v) => set("address", v)}
                    placeholder="Street, town"
                    autoComplete="street-address"
                  />
                </div>
              </div>

              <Banner msg={detailsMsg} onClose={() => setDetailsMsg(null)} />

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                {dirty && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm(saved);
                      setDetailsMsg(null);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Discard
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!dirty}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={15} />
                  Save changes
                </button>
              </div>
            </form>
          </Section>

          <Section icon={<KeyRound size={18} />} title="Change password" hint="Use at least 8 characters.">
            <form onSubmit={onChangePassword} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <PasswordField
                    label="Current password"
                    id="current"
                    value={current}
                    onChange={setCurrent}
                    autoComplete="current-password"
                  />
                </div>
                <PasswordField label="New password" id="new" value={next} onChange={setNext} autoComplete="new-password" />
                <PasswordField
                  label="Confirm new password"
                  id="confirm"
                  value={confirm}
                  onChange={setConfirm}
                  autoComplete="new-password"
                />
              </div>

              <Banner msg={pwMsg} onClose={() => setPwMsg(null)} />

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
                >
                  <KeyRound size={15} />
                  Update password
                </button>
              </div>
            </form>
          </Section>
        </div>
      </div>
    </div>
  );
}
