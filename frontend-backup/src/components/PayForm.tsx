import { useState, type FormEvent } from "react";
import { inputClass } from "./StudentParts";
import { methodLabels, todayISO, type PaidDetails, type PayMethod } from "../data/studentStore";

export function PayForm({
  studentName,
  course,
  month,
  amount,
  onCancel,
  onSave,
}: {
  studentName: string;
  course: string;
  month: string;
  amount: number;
  onCancel: () => void;
  onSave: (d: PaidDetails) => void;
}) {
  const [amt, setAmt] = useState(String(amount));
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState<PayMethod>("CASH");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amt);
    if (!Number.isFinite(value) || value <= 0) return setError("Enter a valid amount.");
    if (!date) return setError("Please choose the payment date.");
    onSave({ amount: value, date, method, reference: reference.trim() });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Record the payment from <span className="font-semibold">{studentName}</span> for{" "}
        <span className="font-semibold">{course}</span> ({month}).
      </p>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="pf-amount" className="mb-1.5 block text-sm font-medium">
          Amount (LKR)
        </label>
        <input
          id="pf-amount"
          inputMode="numeric"
          value={amt}
          onChange={(e) => setAmt(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="pf-date" className="mb-1.5 block text-sm font-medium">
          Payment date
        </label>
        <input
          id="pf-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="pf-method" className="mb-1.5 block text-sm font-medium">
          Payment method
        </label>
        <select
          id="pf-method"
          value={method}
          onChange={(e) => setMethod(e.target.value as PayMethod)}
          className={`${inputClass} bg-white`}
        >
          {(Object.keys(methodLabels) as PayMethod[]).map((m) => (
            <option key={m} value={m}>
              {methodLabels[m]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="pf-ref" className="mb-1.5 block text-sm font-medium">
          Reference number (optional)
        </label>
        <input
          id="pf-ref"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Mark as paid
        </button>
      </div>
    </form>
  );
}
