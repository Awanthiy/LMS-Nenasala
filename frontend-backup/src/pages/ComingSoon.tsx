import { Construction } from "lucide-react";

export default function ComingSoon({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
      <Construction size={36} className="mb-3 text-brand-600" />
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">This page will be built soon.</p>
    </div>
  );
}
