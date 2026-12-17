import { useEffect, useState } from "react";
import { Upload } from "lucide-react";

export function AssignmentCard({ title }: { title: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-bold"><Upload size={18} /> Assignment</h2>
      <p className="mt-1 text-sm font-semibold">{title}</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
        <li>Watch the video and read the tute.</li>
        <li>Write your answers on paper.</li>
        <li>Take a clear photo or make a PDF, then choose it below.</li>
      </ol>
      <input
        type="file"
        accept=".pdf,image/*"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="mt-3 block w-full text-sm"
      />
      {file && url && (
        <div className="mt-3">
          {file.type.startsWith("image/") ? (
            <img src={url} alt="Your answer" className="max-h-64 w-full rounded-xl border object-contain" />
          ) : (
            <iframe src={url} title="Your answer" className="h-64 w-full rounded-xl border" />
          )}
          <a href={url} target="_blank" rel="noreferrer" className="mt-2 block text-sm font-medium text-brand-700 underline">
            Open full view
          </a>
        </div>
      )}
      <p className="mt-2 text-xs text-amber-700">Demo only: the file is not sent to your teacher yet.</p>
    </section>
  );
}
