import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Plus, X } from "lucide-react";
import { YouTubePlayer } from "../../components/YouTubePlayer";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { CURRENT_MONTH, MONTHS } from "../../data/studentStore";
import type { LessonNote, LessonVideo } from "../../data/portalStore";
import { teacherLessonStore, useTeacherLessons, type TeacherLesson } from "../../data/teacherLessonStore";
import { getYouTubeId, youtubeUrl } from "../../utils/youtube";

interface VideoRow {
  title: string;
  url: string;
  minutes: string;
}

interface NoteRow {
  title: string;
  pages: string;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mb-3 text-sm text-slate-500">{hint}</p>}
      {!hint && <div className="mb-3" />}
      {children}
    </section>
  );
}

function LessonForm({
  course,
  editing,
  defaultMonth,
}: {
  course: string;
  editing?: TeacherLesson;
  defaultMonth: string;
}) {
  const navigate = useNavigate();

  const [month, setMonth] = useState(editing?.month ?? defaultMonth);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [intro, setIntro] = useState(editing?.intro ?? "");
  const [goals, setGoals] = useState<string[]>(
    editing && editing.goals.length > 0 ? editing.goals : ["", "", ""]
  );
  const [videos, setVideos] = useState<VideoRow[]>(
    editing && editing.videos.length > 0
      ? editing.videos.map((v) => ({ title: v.title, url: youtubeUrl(v.videoId), minutes: String(v.minutes) }))
      : [{ title: "", url: "", minutes: "10" }]
  );
  const [notes, setNotes] = useState<NoteRow[]>(
    editing ? editing.notes.map((n) => ({ title: n.title, pages: String(n.pages) })) : []
  );
  const [error, setError] = useState("");

  const back = `/teacher/subjects/${encodeURIComponent(course)}?month=${encodeURIComponent(month)}`;
  const wasPublished = Boolean(editing?.published);

  function setVideo(i: number, changes: Partial<VideoRow>) {
    setVideos((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...changes } : r)));
  }

  function save(publish: boolean) {
    const t = title.trim();
    if (t.length < 3) return setError("Please enter a lesson title (at least 3 characters).");
    if (intro.trim().length < 10) return setError("Please write a short intro (at least 10 characters).");

    const cleanGoals = goals.map((g) => g.trim()).filter(Boolean);
    if (cleanGoals.length === 0) return setError("Add at least one thing the student will learn.");

    const parsedVideos: LessonVideo[] = [];
    for (let i = 0; i < videos.length; i++) {
      const v = videos[i];
      const url = v.url.trim();
      const vTitle = v.title.trim();
      if (!url && !vTitle) continue;
      if (!url) return setError(`Video ${i + 1}: add the YouTube link.`);
      const id = getYouTubeId(url);
      if (!id) return setError(`Video ${i + 1}: this is not a valid YouTube link.`);
      const minutes = Math.round(Number(v.minutes));
      if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) {
        return setError(`Video ${i + 1}: enter the length in minutes (1 to 600).`);
      }
      const isMain = parsedVideos.length === 0;
      if (!isMain && !vTitle) return setError(`Video ${i + 1}: give this video a title.`);
      parsedVideos.push({ title: vTitle || `${t}: main lesson`, videoId: id, minutes });
    }

    if (publish && parsedVideos.length === 0) {
      return setError("Add the main video link before publishing.");
    }

    const parsedNotes: LessonNote[] = [];
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      const nTitle = n.title.trim();
      if (!nTitle) continue;
      const pages = Math.round(Number(n.pages));
      if (!Number.isFinite(pages) || pages < 1 || pages > 200) {
        return setError(`Tute ${i + 1}: enter the number of pages (1 to 200).`);
      }
      parsedNotes.push({ title: nTitle, pages });
    }

    const input = {
      course,
      month,
      title: t,
      intro: intro.trim(),
      goals: cleanGoals,
      videos: parsedVideos,
      notes: parsedNotes,
    };

    if (editing) teacherLessonStore.update(editing.id, input, publish);
    else teacherLessonStore.add(input, publish);

    navigate(`/teacher/subjects/${encodeURIComponent(course)}?month=${encodeURIComponent(month)}`);
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <Link to={back} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft size={16} /> Back to {course}
      </Link>

      <div>
        <h2 className="text-2xl font-bold">{editing ? "Edit lesson" : "New lesson"}</h2>
        <p className="text-sm text-slate-500">
          {course}
          {editing && (
            <span
              className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                wasPublished ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"
              }`}
            >
              {wasPublished ? "Published" : "Draft"}
            </span>
          )}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Section title="Lesson details">
        <div className="space-y-4">
          <div>
            <label htmlFor="l-month" className="mb-1.5 block text-sm font-medium">
              Month
            </label>
            <select
              id="l-month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className={`${inputClass} bg-white`}
            >
              {MONTHS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="l-title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <input
              id="l-title"
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: Photosynthesis"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="l-intro" className="mb-1.5 block text-sm font-medium">
              Short intro for the student
            </label>
            <textarea
              id="l-intro"
              rows={3}
              maxLength={300}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="Write one or two friendly sentences about this lesson."
              className={`${inputClass} resize-y`}
            />
            <p className="mt-1 text-right text-xs text-slate-400">{intro.length}/300</p>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">You will learn</p>
            <div className="space-y-2">
              {goals.map((g, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={g}
                    maxLength={100}
                    onChange={(e) => setGoals((rows) => rows.map((r, idx) => (idx === i ? e.target.value : r)))}
                    placeholder={`Point ${i + 1}`}
                    aria-label={`Learning point ${i + 1}`}
                    className={inputClass}
                  />
                  {goals.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setGoals((rows) => rows.filter((_, idx) => idx !== i))}
                      aria-label={`Remove point ${i + 1}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {goals.length < 5 && (
              <button
                type="button"
                onClick={() => setGoals((rows) => [...rows, ""])}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
              >
                <Plus size={14} />
                Add a point
              </button>
            )}
          </div>
        </div>
      </Section>

      <Section
        title="Videos"
        hint="Upload the video to YouTube as Unlisted, then paste the link. The first video is the main lesson."
      >
        <div className="space-y-4">
          {videos.map((v, i) => {
            const id = v.url.trim() ? getYouTubeId(v.url) : null;
            return (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{i === 0 ? "Main video" : `Extra video ${i}`}</p>
                  {videos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVideos((rows) => rows.filter((_, idx) => idx !== i))}
                      aria-label={`Remove video ${i + 1}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                  <input
                    value={v.title}
                    maxLength={80}
                    onChange={(e) => setVideo(i, { title: e.target.value })}
                    placeholder={i === 0 ? "Title (optional)" : "Title, for example Quick recap"}
                    aria-label={`Video ${i + 1} title`}
                    className={inputClass}
                  />
                  <input
                    value={v.minutes}
                    inputMode="numeric"
                    onChange={(e) => setVideo(i, { minutes: e.target.value })}
                    placeholder="Minutes"
                    aria-label={`Video ${i + 1} length in minutes`}
                    className={inputClass}
                  />
                </div>
                <input
                  value={v.url}
                  onChange={(e) => setVideo(i, { url: e.target.value })}
                  placeholder="https://youtu.be/..."
                  aria-label={`Video ${i + 1} YouTube link`}
                  className={`${inputClass} mt-3`}
                />
                {v.url.trim() &&
                  (id ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-green-700">
                      <CheckCircle2 size={14} />
                      The link looks good.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-red-700">This is not a valid YouTube link.</p>
                  ))}
                {i === 0 && id && (
                  <div className="mt-3 max-w-md">
                    <YouTubePlayer key={id} videoId={id} title="Preview of the main video" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {videos.length < 6 && (
          <button
            type="button"
            onClick={() => setVideos((rows) => [...rows, { title: "", url: "", minutes: "5" }])}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
          >
            <Plus size={14} />
            Add an extra video
          </button>
        )}
      </Section>

      <Section
        title="Tutes"
        hint="Add the notes and practice sheets for this lesson. Uploading the PDF itself will work once file storage is connected, so for now only the title and page count are saved."
      >
        {notes.length === 0 ? (
          <p className="text-sm text-slate-500">No tutes yet.</p>
        ) : (
          <div className="space-y-2">
            {notes.map((n, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={n.title}
                  maxLength={80}
                  onChange={(e) =>
                    setNotes((rows) => rows.map((r, idx) => (idx === i ? { ...r, title: e.target.value } : r)))
                  }
                  placeholder="Title, for example Photosynthesis tute"
                  aria-label={`Tute ${i + 1} title`}
                  className={inputClass}
                />
                <input
                  value={n.pages}
                  inputMode="numeric"
                  onChange={(e) =>
                    setNotes((rows) => rows.map((r, idx) => (idx === i ? { ...r, pages: e.target.value } : r)))
                  }
                  placeholder="Pages"
                  aria-label={`Tute ${i + 1} pages`}
                  className={`${inputClass} w-24 shrink-0`}
                />
                <button
                  type="button"
                  onClick={() => setNotes((rows) => rows.filter((_, idx) => idx !== i))}
                  aria-label={`Remove tute ${i + 1}`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
        {notes.length < 6 && (
          <button
            type="button"
            onClick={() => setNotes((rows) => [...rows, { title: "", pages: "1" }])}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
          >
            <Plus size={14} />
            Add a tute
          </button>
        )}
      </Section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          to={back}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-center text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="button"
          onClick={() => save(false)}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {wasPublished ? "Move to draft" : "Save as draft"}
        </button>
        <button
          type="button"
          onClick={() => save(true)}
          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {wasPublished ? "Save changes" : "Publish"}
        </button>
      </div>
    </div>
  );
}

export default function TeacherLessonEditor() {
  const teacher = useTeacherContext();
  const { course = "", id } = useParams();
  const [params] = useSearchParams();
  const all = useTeacherLessons();

  const editing = id ? all.find((l) => l.id === Number(id) && l.course === course) : undefined;
  const monthParam = params.get("month") ?? "";
  const defaultMonth = MONTHS.includes(monthParam) ? monthParam : CURRENT_MONTH;

  if (!teacher.classes.includes(course) || (id && !editing)) {
    return (
      <div className="space-y-4">
        <Link
          to="/teacher/subjects"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to my subjects
        </Link>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          We could not find this lesson. This is sample data, so lessons you added earlier disappear when the page is refreshed.
        </p>
      </div>
    );
  }

  return <LessonForm key={id ?? "new"} course={course} editing={editing} defaultMonth={defaultMonth} />;
}
