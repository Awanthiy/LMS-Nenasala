import { useEffect, useState } from "react";
import { api } from "../../api/client";

type Message = { id: number; name: string; email: string; phone: string; subject: string; message: string; createdAt: string };

export default function WebsiteMessages() {
  const [items, setItems] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong.");
  const load = () => api<Message[]>("/website/messages").then(setItems).catch(fail);

  useEffect(() => {
    load();
  }, []);

  async function remove(id: number) {
    if (!window.confirm("Delete this message?")) return;
    try {
      await api(`/website/messages/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      fail(e);
    }
  }

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-700">{error}</p>}
      {items.length === 0 && <p className="text-sm text-slate-500">No messages yet.</p>}
      {items.map((m) => (
        <article key={m.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
          <div className="flex justify-between gap-3">
            <b>{m.subject}</b>
            <button onClick={() => remove(m.id)} className="font-semibold text-red-700">Delete</button>
          </div>
          <p className="mt-1 text-slate-500">{m.name} · {m.email} {m.phone && `· ${m.phone}`} · {new Date(m.createdAt).toLocaleString()}</p>
          <p className="mt-2 whitespace-pre-line">{m.message}</p>
        </article>
      ))}
    </div>
  );
}