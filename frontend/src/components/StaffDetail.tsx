import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, KeyRound, Power } from "lucide-react";
import { api } from "../api/client";
import type { StaffUser } from "../data/userStore";

interface Details {
  lastLoginAt: string | null;
  profile: { email: string; phone: string; nic: string; address: string; photo: string } | null;
}

const button = "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold";

export function StaffDetail({ user, onBack, onReset, onToggle }: { user: StaffUser; onBack: () => void; onReset: () => void; onToggle: () => void }) {
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Details>(`/users/${user.id}`).then(setDetails).catch((e: Error) => setError(e.message));
  }, [user.id]);

  const p = details?.profile;
  const active = user.status === "ACTIVE";
  const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  const rows: [string, ReactNode][] = [
    ["Username", user.username],
    ["Role", user.role === "ADMIN" ? "Admin" : "Office staff"],
    ["Status", active ? "Active" : "Inactive"],
    ["Phone", p?.phone || "-"],
    ["Email", p?.email || "-"],
    ["NIC", p?.nic || "-"],
    ["Address", p?.address || "-"],
    ["Created", when(user.createdAt)],
    ["Last login", details?.lastLoginAt ? when(details.lastLoginAt) : "-"],
  ];

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft size={16} /> Back to staff accounts
      </button>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
      <section className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xl font-semibold text-brand-800">
          {p?.photo ? <img src={p.photo} alt="" className="h-full w-full object-cover" /> : user.name.charAt(0)}
        </div>
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{user.name}</h2>
        <button onClick={onReset} className={`${button} border-slate-300 text-slate-700 hover:bg-slate-50`}>
          <KeyRound size={15} /> Reset password
        </button>
        <button onClick={onToggle} className={`${button} ${active ? "border-red-200 text-red-700 hover:bg-red-50" : "border-green-300 text-green-700 hover:bg-green-50"}`}>
          <Power size={15} /> {active ? "Deactivate" : "Activate"}
        </button>
      </section>
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4 sm:px-5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 py-2.5 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
