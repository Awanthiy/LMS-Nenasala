import { Building2, Receipt, KeyRound } from "lucide-react";
import type { ReactNode } from "react";

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          {icon}
        </div>
        <h2 className="font-semibold">{title}</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({ label, id, defaultValue, placeholder }: { label: string; id: string; defaultValue?: string; placeholder?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
      />
    </div>
  );
}

export default function AdminSettings() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-sm text-slate-500">
          Saving is not connected yet. It will work once the backend is ready.
        </p>
      </div>

      <Section icon={<Building2 size={18} />} title="Nenasala details">
        <Field label="Nenasala name" id="name" defaultValue="Nenasala Learning Centre" />
        <Field label="Phone" id="phone" placeholder="07X XXX XXXX" />
        <div className="sm:col-span-2">
          <Field label="Address" id="address" placeholder="Street, town" />
        </div>
      </Section>

      <Section icon={<Receipt size={18} />} title="Fees and numbering">
        <Field label="Currency" id="currency" defaultValue="LKR" />
        <Field label="Default monthly fee" id="fee" placeholder="5000" />
        <Field label="Registration number prefix" id="prefix" defaultValue="NNS" />
      </Section>

      <Section icon={<KeyRound size={18} />} title="My account">
        <Field label="Current password" id="current" />
        <div />
        <Field label="New password" id="new" />
        <Field label="Confirm new password" id="confirm" />
      </Section>

      <div className="flex justify-end">
        <button
          disabled
          className="cursor-not-allowed rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white opacity-50"
        >
          Save changes
        </button>
      </div>
    </div>
  );
}



