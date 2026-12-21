import type { ReactNode } from "react";
import { Building2, Receipt, KeyRound, Save } from "lucide-react";

// Sample data only. Set to false once this page is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = true;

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
  type = "text",
  defaultValue,
  placeholder,
  autoComplete,
}: {
  label: string;
  id: string;
  type?: string;
  defaultValue?: string;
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
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
      />
    </div>
  );
}

export default function AdminSettings() {
  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="sr-only">Settings</h1>
            {IS_SAMPLE_DATA && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Saving is not connected yet. It will work once the backend is ready.
          </p>
        </div>
        <button
          disabled
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Save size={15} />
          Save changes
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {/* Left: Nenasala + fees */}
        <div className="space-y-6">
          <Section icon={<Building2 size={18} />} title="Nenasala details" hint="Shown on receipts and messages.">
            <Field label="Nenasala name" id="name" defaultValue="Nenasala Learning Centre" />
            <Field label="Phone" id="phone" placeholder="07X XXX XXXX" />
            <div className="sm:col-span-2">
              <Field label="Address" id="address" placeholder="Street, town" />
            </div>
          </Section>

          <Section icon={<Receipt size={18} />} title="Fees and numbering" hint="Used when adding new students.">
            <Field label="Currency" id="currency" defaultValue="LKR" />
            <Field label="Default monthly fee" id="fee" placeholder="5000" />
            <Field label="Registration number prefix" id="prefix" defaultValue="NNS" />
          </Section>
        </div>

        {/* Right: my account */}
        <aside className="lg:sticky lg:top-24">
          <Section icon={<KeyRound size={18} />} title="My account" hint="Change your password." columns={1}>
            <Field label="Current password" id="current" type="password" autoComplete="current-password" />
            <Field label="New password" id="new" type="password" autoComplete="new-password" />
            <Field label="Confirm new password" id="confirm" type="password" autoComplete="new-password" />
          </Section>
        </aside>
      </div>
    </div>
  );
}
