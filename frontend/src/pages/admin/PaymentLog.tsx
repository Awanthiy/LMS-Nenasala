import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { fmtDateTime, methodLabels, money, usePaymentLog } from "../../data/studentStore";

type Filter = "ALL" | "PAID" | "VOIDED";

const filters: { key: Filter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "PAID", label: "Recorded" },
  { key: "VOIDED", label: "Voided" },
];

export default function AdminPaymentLog() {
  const log = usePaymentLog();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      log.filter((e) => {
        const matchesFilter = filter === "ALL" || e.action === filter;
        const matchesQuery =
          !q ||
          e.studentName.toLowerCase().includes(q) ||
          e.regNo.toLowerCase().includes(q) ||
          e.by.toLowerCase().includes(q);
        return matchesFilter && matchesQuery;
      }),
    [log, filter, q],
  );

  const voidedCount = log.filter((e) => e.action === "VOIDED").length;

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <Link to="/admin/payments" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft size={16} /> Back to payments
      </Link>

      <div>
        <h1 className="text-xl font-semibold text-slate-900">Payment log</h1>
        <p className="text-sm text-slate-500">
          Who recorded each payment, and who voided one and why. The log is kept for this session only until the backend is ready.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student, reg. no or staff name"
              aria-label="Search payment log"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
          </div>
          <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs font-semibold">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-md px-3 py-1.5 ${
                  filter === f.key ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {f.label}
                {f.key === "VOIDED" && voidedCount > 0 ? ` (${voidedCount})` : ""}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {log.length === 0 ? "Nothing has been recorded yet. Payments marked paid or voided will appear here." : "No entries match."}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((e) => (
              <li key={e.id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      e.action === "VOIDED" ? "bg-rose-50 text-rose-700" : "bg-green-50 text-green-700"
                    }`}
                  >
                    {e.action === "VOIDED" ? "Voided" : "Recorded"}
                  </span>
                  <p className="text-sm font-semibold">{e.studentName}</p>
                  <p className="text-xs text-slate-500">{e.regNo}</p>
                  <p className="ml-auto text-sm font-semibold tabular-nums">{money(e.amount)}</p>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {e.course} ({e.month})
                  {e.method ? ` · ${methodLabels[e.method]}` : ""}
                  {e.reference ? ` · Ref ${e.reference}` : ""}
                </p>
                {e.reason && (
                  <p className="mt-1 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">Reason: {e.reason}</p>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  {e.action === "VOIDED" ? "Voided" : "Recorded"} by {e.by} &middot; {fmtDateTime(e.at)}
                  {e.originalBy ? ` · Originally recorded by ${e.originalBy}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
