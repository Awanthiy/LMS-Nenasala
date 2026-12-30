import { useEffect, useState, type FormEvent } from "react";
import { api, TOKEN_KEY } from "../../api/client";

type WebEvent = { id: number; title: string; category: string; date: string | null; time: string; venue: string; text: string; photo: string };

const API = import.meta.env.DEV ? "http://localhost:5000/api" : "/api";
const input = "rounded-lg border border-slate-200 px-3 py-2 text-sm";

export default function WebsiteEvents() {
  const [events, setEvents] = useState<WebEvent[]>([]);
  const [edit, setEdit] = useState<WebEvent | null>(null);
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong.");
  const load = () => api<WebEvent[]>("/website/events").then(setEvents).catch(fail);

  useEffect(() => {
    load();
  }, []);

  function choose(event: WebEvent | null) {
    setEdit(event);
    setPhoto(event?.photo ?? "");
    setError("");
  }

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch(`${API}/uploads`, { method: "POST", headers: { Authorization: `Bearer ${sessionStorage.getItem(TOKEN_KEY)}` }, body: data });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message ?? "Upload failed. Use a photo under 4 MB.");
      if (body.data.kind !== "image") throw new Error("Choose a photo, not a PDF.");
      setPhoto(body.data.url);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await api(edit ? `/website/events/${edit.id}` : "/website/events", {
        method: edit ? "PUT" : "POST",
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), photo }),
      });
      form.reset();
      choose(null);
      await load();
    } catch (err) {
      fail(err);
    }
  }

  async function remove(event: WebEvent) {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    try {
      await api(`/website/events/${event.id}`, { method: "DELETE" });
      if (edit?.id === event.id) choose(null);
      await load();
    } catch (err) {
      fail(err);
    }
  }

  return (
    <div className="space-y-5">
      {error && <p className="text-sm text-red-700">{error}</p>}
      <form key={edit?.id ?? "new"} onSubmit={save} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <input className={input} name="title" placeholder="Title" defaultValue={edit?.title} required />
        <input className={input} name="category" placeholder="Type (News, Workshop, Course...)" defaultValue={edit?.category} required />
        <input className={input} name="date" type="date" aria-label="Date" defaultValue={edit?.date?.slice(0, 10)} />
        <input className={input} name="time" placeholder="Time (9.00 a.m.)" defaultValue={edit?.time} />
        <input className={`${input} sm:col-span-2`} name="venue" placeholder="Venue" defaultValue={edit?.venue} />
        <textarea className={`${input} sm:col-span-2`} name="text" rows={5} placeholder="Description" defaultValue={edit?.text} required />
        <label className="text-sm text-slate-600 sm:col-span-2">
          Photo (under 4 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0])} className="mt-1 block" />
        </label>
        {photo && <img src={API.replace(/\/api$/, "") + photo} alt="" className="h-28 rounded-lg object-cover" />}
        <div className="flex gap-3 sm:col-span-2">
          <button disabled={busy} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Uploading..." : edit ? "Update" : "Add"}</button>
          {edit && <button type="button" onClick={() => choose(null)} className="text-sm text-slate-600">Cancel</button>}
        </div>
      </form>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {events.map((ev) => (
          <li key={ev.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
            <span className="flex-1"><b>{ev.title}</b> · {ev.category} · {ev.date?.slice(0, 10) ?? "No date"}</span>
            <button onClick={() => choose(ev)} className="font-semibold text-brand-700">Edit</button>
            <button onClick={() => remove(ev)} className="font-semibold text-red-700">Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}