import WebsiteApplications from "./WebsiteApplications";
import WebsiteMessages from "./WebsiteMessages";
import WebsiteEvents from "./WebsiteEvents";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../api/client";

type Registration = { id: number; name: string; phone: string; course: string; message: string; createdAt: string };
type Vacancy = { id: number; title: string; company: string; place: string; closing: string };

const card = "overflow-x-auto rounded-xl border border-slate-200 bg-white";
const input = "h-10 rounded-lg border border-slate-200 px-3 text-sm";
const cell = "border-b border-slate-100 px-4 py-3 text-left align-top";

export default function Website() {
  const [tab, setTab] = useState<"reg" | "vac" | "ev" | "msg" | "app">("reg");
  const [regs, setRegs] = useState<Registration[]>([]);
  const [jobs, setJobs] = useState<Vacancy[]>([]);
  const [edit, setEdit] = useState<Vacancy | null>(null);
  const [error, setError] = useState("");

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong.");
  const loadJobs = () => api<Vacancy[]>("/website/vacancies/all").then(setJobs).catch(fail);

  useEffect(() => {
    api<Registration[]>("/website/registrations").then(setRegs).catch(fail);
    loadJobs();
  }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await api(edit ? `/website/vacancies/${edit.id}` : "/website/vacancies", {
        method: edit ? "PUT" : "POST",
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      form.reset();
      setEdit(null);
      setError("");
      await loadJobs();
    } catch (err) {
      fail(err);
    }
  }

  async function remove(job: Vacancy) {
    if (!window.confirm(`Delete "${job.title}"?`)) return;
    try {
      await api(`/website/vacancies/${job.id}`, { method: "DELETE" });
      if (edit?.id === job.id) setEdit(null);
      await loadJobs();
    } catch (err) {
      fail(err);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {([["reg", `Registrations (${regs.length})`], ["vac", "Vacancies"], ["ev", "Events & News"], ["msg", "Messages"], ["app", "Applications"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === key ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}

      {tab === "app" ? <WebsiteApplications /> : tab === "msg" ? <WebsiteMessages /> : tab === "ev" ? <WebsiteEvents /> : tab === "reg" ? (
        <div className={card}>
          <table className="w-full text-sm">
            <thead><tr>{["Date", "Name", "Phone", "Course", "Message"].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
            <tbody>
              {regs.map((r) => (
                <tr key={r.id}>
                  <td className={cell}>{new Date(r.createdAt).toLocaleString()}</td>
                  <td className={cell}>{r.name}</td>
                  <td className={cell}>{r.phone}</td>
                  <td className={cell}>{r.course}</td>
                  <td className={cell}>{r.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <form key={edit?.id ?? "new"} onSubmit={save} className="flex flex-wrap gap-2">
            <input className={input} name="title" placeholder="Job title" defaultValue={edit?.title} required />
            <input className={input} name="company" placeholder="Company" defaultValue={edit?.company} required />
            <input className={input} name="place" placeholder="Location" defaultValue={edit?.place} required />
            <input className={input} name="closing" type="date" aria-label="Closing date" defaultValue={edit?.closing.slice(0, 10)} required />
            <button className="rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">{edit ? "Update" : "Add vacancy"}</button>
            {edit && <button type="button" onClick={() => setEdit(null)} className="px-3 text-sm text-slate-600">Cancel</button>}
          </form>
          <div className={card}>
            <table className="w-full text-sm">
              <thead><tr>{["Job", "Company", "Location", "Closing", ""].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className={cell}>{j.title}</td>
                    <td className={cell}>{j.company}</td>
                    <td className={cell}>{j.place}</td>
                    <td className={cell}>{j.closing.slice(0, 10)}</td>
                    <td className={cell}>
                      <button onClick={() => setEdit(j)} className="mr-3 font-semibold text-brand-700">Edit</button>
                      <button onClick={() => remove(j)} className="font-semibold text-red-700">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}