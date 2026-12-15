import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { useStudentContext } from "../../hooks/useStudentContext";
import { fmtDate, methodLabels, money, type MonthPayment } from "../../data/studentStore";

function Pill({ status }: { status: MonthPayment["status"] }) {
  if (status === "PAID") {
    return <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">Paid</span>;
  }
  if (status === "UNPAID") {
    return <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">Unpaid</span>;
  }
  return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Not due</span>;
}

function detail(p: MonthPayment) {
  if (p.status !== "PAID") return "";
  const method = p.method ? methodLabels[p.method] : "";
  return [fmtDate(p.date), method].filter(Boolean).join(" · ");
}

export default function StudentFees() {
  const student = useStudentContext();

  const owed = student.enrollments
    .flatMap((e) => e.payments)
    .filter((p) => p.status === "UNPAID")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">My fees</h1>
        <p className="text-sm text-slate-500">Fees are paid at the Nenasala office.</p>
      </div>

      {owed > 0 ? (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-4 text-amber-900">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">You have {money(owed)} to pay</p>
            <p className="text-sm">Your lessons open as soon as the office records the payment.</p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl bg-green-50 px-4 py-4 text-green-800">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
          <p className="font-semibold">All your fees are paid. Thank you!</p>
        </div>
      )}

      {student.enrollments.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          You are not in any class yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {student.enrollments.map((e) => (
            <section key={e.course} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-1 font-semibold">{e.course}</h2>
              <ul className="divide-y divide-slate-100">
                {e.payments.map((p) => (
                  <li key={p.month} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{p.month}</p>
                      <p className="text-xs text-slate-500">
                        {money(p.amount)}
                        {detail(p) ? ` · ${detail(p)}` : ""}
                      </p>
                    </div>
                    <Pill status={p.status} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-600">
        <Info size={15} className="mt-0.5 shrink-0" />
        If a payment looks wrong, please talk to the Nenasala office and show your receipt.
      </p>
    </div>
  );
}



