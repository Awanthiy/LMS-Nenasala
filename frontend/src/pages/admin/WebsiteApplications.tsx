import { useEffect, useState } from "react";
import { api, TOKEN_KEY } from "../../api/client";

type Application = { id: number; job: string; name: string; phone: string; email: string; address: string; education: string; experience: string; createdAt: string; cvSize: number };

export default function WebsiteApplications() {
  const [items, setItems] = useState<Application[]>([]);
  const [error, setError] = useState("");
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong.");
  const load = () => api<Application[]>("/website/applications").then(setItems).catch(fail);

  useEffect(() => {
    load();
  }, []);

  async function downloadCv(id: number) {
    try {
      const base = import.meta.env.DEV ? "http://localhost:5000/api" : "/api";
      const res = await fetch(`${base}/website/applications/${id}/cv`, { headers: { Authorization: `Bearer ${sessionStorage.getItem(TOKEN_KEY)}` } });
      if (!res.ok) throw new Error("Could not download the CV.");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await res.blob());
      link.download = `cv-${id}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (e) {
      fail(e);
    }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this application?")) return;
    try {
      await api(`/website/applications/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      fail(e);
    }
  }

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-700">{error}</p>}
      {items.length === 0 && <p className="text-sm text-slate-500">No applications yet.</p>}
      {items.map((a) => (
        <article key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
          <div className="flex justify-between gap-3">
            <b>{a.job}</b>
            <button onClick={() => remove(a.id)} className="font-semibold text-red-700">Delete</button>
          </div>
          <p className="mt-1 text-slate-500">{a.name} · {a.phone} {a.email && `· ${a.email}`} · {new Date(a.createdAt).toLocaleString()}</p>
          <p className="mt-2">{a.address}</p>
          <p className="mt-2 whitespace-pre-line"><b>Education:</b> {a.education}</p>
          {a.experience && <p className="mt-2 whitespace-pre-line"><b>Experience:</b> {a.experience}</p>}
          {a.cvSize > 0 && <button onClick={() => downloadCv(a.id)} className="mt-3 font-semibold text-brand-700">Download CV</button>}
        </article>
      ))}
    </div>
  );
}