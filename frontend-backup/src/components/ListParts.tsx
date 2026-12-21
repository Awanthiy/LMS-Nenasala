import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Eye, type LucideIcon } from "lucide-react";
import { inputClass } from "./StudentParts";

export function Stat({
  label,
  value,
  icon: Icon,
  tint,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tint: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold sm:text-3xl">{value}</p>
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} />
      </div>
    </div>
  );
}

export function SelectBox({
  icon: Icon,
  value,
  onChange,
  label,
  children,
}: {
  icon: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
      >
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

export function EyeLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      aria-label={label}
      title="View details"
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
    >
      <Eye size={16} />
    </Link>
  );
}

export function ClassChips({ names }: { names: string[] }) {
  if (names.length === 0) return <span className="text-xs text-slate-400">No classes</span>;
  const shown = names.slice(0, 2);
  const extra = names.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((n) => (
        <span key={n} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          {n}
        </span>
      ))}
      {extra > 0 && (
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">+{extra}</span>
      )}
    </div>
  );
}

export function PickClassForm({
  options,
  hint,
  submitLabel,
  onCancel,
  onSave,
}: {
  options: string[];
  hint: string;
  submitLabel: string;
  onCancel: () => void;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(options[0] ?? "");

  if (options.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Every class is already added.</p>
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
        <label htmlFor="pick-class" className="mb-1.5 block text-sm font-medium">
          Class
        </label>
        <select
          id="pick-class"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={`${inputClass} bg-white`}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          onClick={() => onSave(value)}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}
