import { useState, type FormEvent, type ReactNode } from "react";
import { Building2, Receipt, KeyRound, Save } from "lucide-react";
import { changePasswordRequest } from "../../api/auth.api";
import { saveSettings } from "../../api/settings.api";
import { useAuth } from "../../hooks/useAuth";
import { useSettings } from "../../data/settingsStore";

type Msg = { kind: "ok" | "error"; text: string } | null;

function Section({
  icon,
  title,
  hint,
  columns = 2,
  children,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  columns?: 1 | 2;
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
      <div className={`mt-5 grid gap-4 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>{children}</div>
    </section>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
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
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
      />
    </div>
  );
}

function Notice({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p
      role={msg.kind === "error" ? "alert" : "status"}
      className={`rounded-lg px-3 py-2.5 text-sm sm:col-span-2 ${
        msg.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"
      }`}
    >
      {msg.text}
    </p>
  );
}

const PREFIX = /^[A-Za-z0-9-]{1,20}$/;

export default function AdminSettings() {
  const { user } = useAuth();
  const saved = useSettings();

  const [name, setName] = useState(saved.name);
  const [phone, setPhone] = useState(saved.phone);
  const [address, setAddress] = useState(saved.address);
  const [currency, setCurrency] = useState(saved.currency);
  const [fee, setFee] = useState(String(saved.defaultFee));
  const [studentPrefix, setStudentPrefix] = useState(saved.studentPrefix);
  const [teacherPrefix, setTeacherPrefix] = useState(saved.teacherPrefix);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [pwSaving, setPwSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const defaultFee = Number(fee);
    if (name.trim().length < 2) return setMsg({ kind: "error", text: "Enter the Nenasala name." });
    if (!Number.isInteger(defaultFee) || defaultFee < 0) {
      return setMsg({ kind: "error", text: "Enter the default monthly fee as a whole number, like 2500." });
    }
    if (!currency.trim()) return setMsg({ kind: "error", text: "Enter the currency, like LKR." });
    if (!PREFIX.test(studentPrefix.trim()) || !PREFIX.test(teacherPrefix.trim())) {
      return setMsg({ kind: "error", text: "Prefixes can use letters, numbers and dashes only (max 20)." });
    }

    setSaving(true);
    try {
      await saveSettings({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        currency: currency.trim(),
        defaultFee,
        studentPrefix: studentPrefix.trim(),
        teacherPrefix: teacherPrefix.trim(),
      });
      setMsg({ kind: "ok", text: "Settings saved." });
    } catch (error) {
      setMsg({ kind: "error", text: error instanceof Error ? error.message : "Could not save the settings." });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (!user) return;
    if (!current) return setPwMsg({ kind: "error", text: "Enter your current password." });
    if (next.length < 8) return setPwMsg({ kind: "error", text: "The new password must be at least 8 characters." });
    if (next !== confirm) return setPwMsg({ kind: "error", text: "The new passwords do not match." });

    setPwSaving(true);
    try {
      await changePasswordRequest(user.id, current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      setPwMsg({ kind: "ok", text: "Password changed." });
    } catch (error) {
      setPwMsg({ kind: "error", text: error instanceof Error ? error.message : "Could not change the password." });
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {/* Left: Nenasala + fees */}
        <form onSubmit={save} className="space-y-6" noValidate>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="sr-only">Settings</h1>
              <p className="mt-1 text-sm text-slate-500">Nenasala details, default fee and ID numbering.</p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <Save size={15} />
              {saving ? "Saving..." : "Save changes"}
            </button>
          </header>

          <Notice msg={msg} />

          <Section icon={<Building2 size={18} />} title="Nenasala details" hint="Shown on receipts and messages.">
            <Field label="Nenasala name" id="name" value={name} onChange={setName} />
            <Field label="Phone" id="phone" value={phone} onChange={setPhone} placeholder="07X XXX XXXX" />
            <div className="sm:col-span-2">
              <Field label="Address" id="address" value={address} onChange={setAddress} placeholder="Street, town" />
            </div>
          </Section>

          <Section icon={<Receipt size={18} />} title="Fees and numbering" hint="Used when adding new students and teachers.">
            <Field label="Currency" id="currency" value={currency} onChange={setCurrency} />
            <Field label="Default monthly fee" id="fee" value={fee} onChange={setFee} placeholder="2500" />
            <Field label="Student ID prefix" id="studentPrefix" value={studentPrefix} onChange={setStudentPrefix} />
            <Field label="Teacher ID prefix" id="teacherPrefix" value={teacherPrefix} onChange={setTeacherPrefix} />
            <p className="text-sm text-slate-500 sm:col-span-2">
              The next IDs will look like {studentPrefix.trim() || "NNS-"}0001 and {teacherPrefix.trim() || "TCH-"}0001.
              People who already have an ID keep it.
            </p>
          </Section>
        </form>

        {/* Right: my account */}
        <aside className="lg:sticky lg:top-24">
          <form onSubmit={changePassword} noValidate>
            <Section icon={<KeyRound size={18} />} title="My account" hint="Change your password." columns={1}>
              <Notice msg={pwMsg} />
              <Field label="Current password" id="current" type="password" value={current} onChange={setCurrent} autoComplete="current-password" />
              <Field label="New password" id="new" type="password" value={next} onChange={setNext} autoComplete="new-password" />
              <Field label="Confirm new password" id="confirm" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
              <button
                type="submit"
                disabled={pwSaving}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pwSaving ? "Changing..." : "Change password"}
              </button>
            </Section>
          </form>
        </aside>
      </div>
    </div>
  );
}
