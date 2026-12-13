import type { LucideIcon } from "lucide-react";

type Tone = "good" | "warn" | "bad" | "neutral";

const toneClass: Record<Tone, string> = {
  good: "text-green-700",
  warn: "text-brand-700",
  bad: "text-red-700",
  neutral: "text-slate-500",
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tint?: string;
  note?: string;
  noteIcon?: LucideIcon;
  noteTone?: Tone;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tint = "bg-brand-50 text-brand-700",
  note,
  noteIcon: NoteIcon,
  noteTone = "neutral",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${tint}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-3xl">{value}</p>
      {note && (
        <p className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${toneClass[noteTone]}`}>
          {NoteIcon && <NoteIcon size={14} />}
          {note}
        </p>
      )}
    </div>
  );
}
