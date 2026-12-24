import { useMyGrades } from "../../hooks/useMyGrades";
import { useEffect, useState, type ChangeEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ClipboardList, FileText, ListChecks, Plus, Upload, X } from "lucide-react";
import { YouTubePlayer } from "../../components/YouTubePlayer";
import { inputClass } from "../../components/StudentParts";
import { useTeacherContext } from "../../hooks/useTeacherContext";
import { CURRENT_MONTH, MONTHS, fmtDate, todayISO } from "../../data/studentStore";
import type { LessonNote, LessonVideo } from "../../data/portalStore";
import { teacherLessonStore, useTeacherLessons, type TeacherLesson } from "../../data/teacherLessonStore";
import { assignmentStore, useAssignments, type AssignmentInput } from "../../data/assignmentStore";
import { quizStore, useQuizzes, type QuizInput, type QuizQuestion } from "../../data/quizStore";
import { getYouTubeId, youtubeUrl } from "../../utils/youtube";

const MAX_PDF_MB = 10;
const ASN_MARKS = [10, 20, 25, 50, 100];
const LETTERS = ["A", "B", "C", "D"];

interface VideoRow {
  title: string;
  url: string;
  minutes: string;
}

interface NoteRow {
  title: string;
  pages: string;
  fileName?: string;
  fileUrl?: string;
  size?: number;
}

interface AsnRow {
  fileName?: string;
  fileUrl?: string;
  size?: number;
  title: string;
  instructions: string;
  deadline: string;
  maxMarks: string;
}

interface QRow {
  text: string;
  options: string[];
  correct: number;
}

interface QuizDraft {
  title: string;
  questions: QRow[];
}

const blankQ = (): QRow => ({ text: "", options: ["", "", "", ""], correct: 0 });

function plusDays(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

function formatSize(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
  defaultGrade,
}: {
  course: string;
  editing?: TeacherLesson;
  defaultMonth: string;
  defaultGrade: number;
}) {
  const navigate = useNavigate();
  const teacher = useTeacherContext();
  const GRADES = useMyGrades();
  const allAssignments = useAssignments();
  const allQuizzes = useQuizzes();

  const [grade, setGrade] = useState<number>(editing?.grade ?? defaultGrade);
  useEffect(() => {
    if (!GRADES.includes(grade)) setGrade(GRADES[0]);
  }, [GRADES, grade]);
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
    editing
      ? editing.notes.map((n) => ({
          title: n.title,
          pages: String(n.pages),
          fileName: n.fileName,
          fileUrl: n.fileUrl,
          size: n.size,
        }))
      : []
  );
  const [newAsn, setNewAsn] = useState<AsnRow[]>([]);
  const [qOpen, setQOpen] = useState("");
  const [qClose, setQClose] = useState("");
  const [qMinutes, setQMinutes] = useState("");
  const [newQuiz, setNewQuiz] = useState<QuizDraft | null>(null);
  const [confirmQuiz, setConfirmQuiz] = useState<number | null>(null);
  const [error, setError] = useState("");

  const back = `/teacher/subjects?grade=${grade}&month=${encodeURIComponent(month)}`;
  const wasPublished = Boolean(editing?.published);

  const existingAsn = allAssignments.filter((a) => {
    const g = (a as typeof a & { grade?: number }).grade;
    return a.course === course && a.month === month && (!g || g === grade);
  });
  const existingQuizzes = allQuizzes.filter((q) => q.course === course && q.month === month && q.grade === grade);

  function setVideo(i: number, changes: Partial<VideoRow>) {
    setVideos((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...changes } : r)));
  }

  function setNote(i: number, changes: Partial<NoteRow>) {
    setNotes((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...changes } : r)));
  }

  function setAsn(i: number, changes: Partial<AsnRow>) {
    setNewAsn((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...changes } : r)));
  }

  function setQ(i: number, changes: Partial<QRow>) {
    setNewQuiz((q) => (q ? { ...q, questions: q.questions.map((r, idx) => (idx === i ? { ...r, ...changes } : r)) } : q));
  }

  function setOption(qi: number, oi: number, value: string) {
    setNewQuiz((q) =>
      q
        ? {
            ...q,
            questions: q.questions.map((r, idx) =>
              idx === qi ? { ...r, options: r.options.map((o, k) => (k === oi ? value : o)) } : r
            ),
          }
        : q
    );
  }

  function pickAsnFile(i: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) return setError("Please choose a PDF file.");
    if (file.size > MAX_PDF_MB * 1024 * 1024) return setError(`This PDF is bigger than ${MAX_PDF_MB} MB.`);

    setError("");
    setAsn(i, { fileName: file.name, fileUrl: URL.createObjectURL(file), size: file.size });
  }

  function pickFile(i: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) return setError("Please choose a PDF file.");
    if (file.size > MAX_PDF_MB * 1024 * 1024) return setError(`This PDF is bigger than ${MAX_PDF_MB} MB.`);

    setError("");
    const url = URL.createObjectURL(file);
    setNotes((rows) =>
      rows.map((r, idx) =>
        idx === i
          ? {
              ...r,
              fileName: file.name,
              fileUrl: url,
              size: file.size,
              title: r.title.trim() ? r.title : file.name.replace(/\.pdf$/i, ""),
            }
          : r
      )
    );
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
      if (!nTitle && !n.fileUrl) continue;
      if (!nTitle) return setError(`Tute ${i + 1}: add a title.`);
      const pages = Math.round(Number(n.pages));
      if (!Number.isFinite(pages) || pages < 1 || pages > 200) {
        return setError(`Tute ${i + 1}: enter the number of pages (1 to 200).`);
      }
      parsedNotes.push({ title: nTitle, pages, fileName: n.fileName, fileUrl: n.fileUrl, size: n.size });
    }

    const parsedAsn: AssignmentInput[] = [];
    for (let i = 0; i < newAsn.length; i++) {
      const r = newAsn[i];
      const aTitle = r.title.trim();
      const aText = r.instructions.trim();
      if (!aTitle && !aText) continue;
      if (aTitle.length < 3) return setError(`Assignment ${i + 1}: enter a title (at least 3 characters).`);
      if (aText.length < 10) return setError(`Assignment ${i + 1}: write the instructions (at least 10 characters).`);
      if (!r.deadline) return setError(`Assignment ${i + 1}: choose a deadline.`);
      if (r.deadline < todayISO()) return setError(`Assignment ${i + 1}: the deadline cannot be in the past.`);
      const max = Number(r.maxMarks);
      if (!Number.isInteger(max) || max < 1 || max > 100) {
        return setError(`Assignment ${i + 1}: maximum marks must be a whole number from 1 to 100.`);
      }
      parsedAsn.push({
        course,
        grade,
        month,
        title: aTitle,
        instructions: aText,
        deadline: r.deadline,
        maxMarks: max,
        attachment: r.fileUrl && r.fileName ? { name: r.fileName, url: r.fileUrl, size: r.size ?? 0 } : undefined,
      } as AssignmentInput);
    }

    let parsedQuiz: QuizInput | null = null;
    if (newQuiz) {
      const qTitle = newQuiz.title.trim();
      const hasContent = qTitle || newQuiz.questions.some((q) => q.text.trim() || q.options.some((o) => o.trim()));
      if (hasContent) {
        if (qTitle.length < 3) return setError("Quiz: enter a title (at least 3 characters).");
        const qs: QuizQuestion[] = [];
        for (let i = 0; i < newQuiz.questions.length; i++) {
          const q = newQuiz.questions[i];
          const text = q.text.trim();
          const filled = q.options.map((o) => o.trim());
          if (!text && filled.every((o) => !o)) continue;
          if (text.length < 3) return setError(`Quiz question ${i + 1}: write the question.`);
          if (filled.filter(Boolean).length < 2) return setError(`Quiz question ${i + 1}: add at least 2 answers.`);
          const opts: string[] = [];
          let correct = -1;
          filled.forEach((o, idx) => {
            if (!o) return;
            if (idx === q.correct) correct = opts.length;
            opts.push(o);
          });
          if (correct < 0) return setError(`Quiz question ${i + 1}: choose the correct answer (it must not be empty).`);
          qs.push({ text, options: opts, correct });
        }
        if (qs.length === 0) return setError("Quiz: add at least one question.");
        if (qOpen && qClose && new Date(qOpen) >= new Date(qClose)) return setError("Quiz: the closing time must be after the opening time.");
        if (qMinutes && !(Number.isInteger(Number(qMinutes)) && Number(qMinutes) >= 1 && Number(qMinutes) <= 300)) return setError("Quiz: the time limit must be 1 to 300 minutes.");
        const iso = (v: string) => (v ? new Date(v).toISOString() : undefined);
        parsedQuiz = { course, grade, month, title: qTitle, questions: qs, opensAt: iso(qOpen), closesAt: iso(qClose), minutes: qMinutes ? Number(qMinutes) : undefined };
      }
    }

    const input = {
      grade,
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

    parsedAsn.forEach((a) => assignmentStore.add(a, teacher.name, publish));
    if (parsedQuiz) quizStore.add(parsedQuiz);

    navigate(`/teacher/subjects?grade=${grade}&month=${encodeURIComponent(month)}`);
  }

  return (
    <div className="w-full space-y-5">
      <Link to={back} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft size={16} /> Back to lessons
      </Link>

      <div>
        <h1 className="text-2xl font-bold">{editing ? "Edit lesson" : "New lesson"}</h1>
        <p className="text-sm text-slate-500">
          {course} &middot; Grade {grade}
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

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Section title="Lesson details">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="l-grade" className="mb-1.5 block text-sm font-medium">
                    Grade
                  </label>
                  <select
                    id="l-grade"
                    value={grade}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    className={`${inputClass} bg-white`}
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        Grade {g}
                      </option>
                    ))}
                  </select>
                </div>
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
            title="Assignment"
            hint={`Optional. Students do the work on paper and upload a photo or PDF. It is created for Grade ${grade}, ${month} when you save.`}
          >
            {existingAsn.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Already given this month</p>
                <ul className="space-y-2">
                  {existingAsn.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <ClipboardList size={16} className="shrink-0 text-brand-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{a.title}</p>
                        <p className="text-xs text-slate-500">
                          {a.maxMarks} marks &middot; Deadline {fmtDate(a.deadline)}
                        </p>
                      </div>
                      <Link to={`/teacher/assignments/${a.id}`} className="shrink-0 text-xs font-semibold text-brand-700 hover:underline">
                        Open
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-4">
              {newAsn.map((r, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">New assignment {i + 1}</p>
                    <button
                      type="button"
                      onClick={() => setNewAsn((rows) => rows.filter((_, idx) => idx !== i))}
                      aria-label={`Remove assignment ${i + 1}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <input
                    value={r.title}
                    maxLength={80}
                    onChange={(e) => setAsn(i, { title: e.target.value })}
                    placeholder="Example: Draw and label a plant cell"
                    aria-label={`Assignment ${i + 1} title`}
                    className={inputClass}
                  />
                  <textarea
                    rows={3}
                    maxLength={400}
                    value={r.instructions}
                    onChange={(e) => setAsn(i, { instructions: e.target.value })}
                    placeholder="Tell the student what to do and what to upload."
                    aria-label={`Assignment ${i + 1} instructions`}
                    className={`${inputClass} mt-3 resize-y`}
                  />
                  <div className="mt-3">
                    {r.fileUrl ? (
                      <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
                        <FileText size={16} className="shrink-0" />
                        <span className="min-w-0 flex-1 truncate">{r.fileName}</span>
                        <span className="shrink-0 text-xs">{formatSize(r.size)}</span>
                        <label className="shrink-0 cursor-pointer text-xs font-semibold underline">
                          Replace
                          <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => pickAsnFile(i, e)} />
                        </label>
                        <button
                          type="button"
                          onClick={() => setAsn(i, { fileName: undefined, fileUrl: undefined, size: undefined })}
                          aria-label="Remove the PDF"
                          className="shrink-0 rounded p-1 text-green-800 hover:bg-green-100"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-3 py-3 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50">
                        <Upload size={16} />
                        Attach a PDF (optional)
                        <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => pickAsnFile(i, e)} />
                      </label>
                    )}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm text-slate-600">
                    Time limit in minutes (optional)
                    <input type="number" min={1} max={300} value={qMinutes} onChange={(e) => setQMinutes(e.target.value)} className={inputClass} />
                  </label>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Deadline</label>
                      <input
                        type="date"
                        value={r.deadline}
                        onChange={(e) => setAsn(i, { deadline: e.target.value })}
                        className={inputClass}
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[1, 3, 7, 14].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setAsn(i, { deadline: plusDays(d) })}
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              r.deadline === plusDays(d)
                                ? "bg-brand-600 text-white"
                                : "border border-slate-200 text-slate-600 hover:border-brand-300"
                            }`}
                          >
                            {d === 1 ? "Tomorrow" : d === 7 ? "1 week" : d === 14 ? "2 weeks" : `${d} days`}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Maximum marks</label>
                      <input
                        value={r.maxMarks}
                        inputMode="numeric"
                        onChange={(e) => setAsn(i, { maxMarks: e.target.value })}
                        className={inputClass}
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {ASN_MARKS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setAsn(i, { maxMarks: String(m) })}
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              r.maxMarks === String(m)
                                ? "bg-brand-600 text-white"
                                : "border border-slate-200 text-slate-600 hover:border-brand-300"
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {newAsn.length < 3 && (
              <button
                type="button"
                onClick={() => setNewAsn((rows) => [...rows, { title: "", instructions: "", deadline: plusDays(7), maxMarks: "10" }])}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
              >
                <Plus size={14} />
                Add an assignment
              </button>
            )}
          </Section>

          <Section
            title="Quiz"
            hint={`Optional. Multiple choice, marked automatically. It is created for Grade ${grade}, ${month} when you save.`}
          >
            {existingQuizzes.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Already given this month</p>
                <ul className="space-y-2">
                  {existingQuizzes.map((q) => {
                    const avg =
                      q.attempts.length > 0
                        ? Math.round(
                            (q.attempts.reduce((s, a) => s + a.score / Math.max(a.total, 1), 0) / q.attempts.length) * 100
                          )
                        : null;
                    return (
                      <li key={q.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                        <ListChecks size={16} className="shrink-0 text-brand-600" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{q.title}</p>
                          <p className="text-xs text-slate-500">
                            {q.questions.length} questions &middot; {q.attempts.length}{" "}
                            {q.attempts.length === 1 ? "student" : "students"} took it
                            {avg !== null ? ` · average ${avg}%` : ""}
                          </p>
                        </div>
                        {confirmQuiz === q.id ? (
                          <span className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => {
                                quizStore.remove(q.id);
                                setConfirmQuiz(null);
                              }}
                              className="text-red-700 hover:underline"
                            >
                              Delete
                            </button>
                            <button type="button" onClick={() => setConfirmQuiz(null)} className="text-slate-500 hover:underline">
                              Keep
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmQuiz(q.id)}
                            className="shrink-0 text-xs font-semibold text-slate-500 hover:text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {newQuiz ? (
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">New quiz</p>
                  <button
                    type="button"
                    onClick={() => setNewQuiz(null)}
                    aria-label="Remove the new quiz"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <X size={16} />
                  </button>
                </div>
                <input
                  value={newQuiz.title}
                  maxLength={80}
                  onChange={(e) => setNewQuiz((q) => (q ? { ...q, title: e.target.value } : q))}
                  placeholder="Example: Forces and motion quiz"
                  aria-label="Quiz title"
                  className={inputClass}
                />

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm text-slate-600">
                    Opens (optional)
                    <input type="datetime-local" value={qOpen} onChange={(e) => setQOpen(e.target.value)} className={inputClass} />
                  </label>
                  <label className="text-sm text-slate-600">
                    Closes (optional)
                    <input type="datetime-local" value={qClose} onChange={(e) => setQClose(e.target.value)} className={inputClass} />
                  </label>
                </div>

                <div className="mt-4 space-y-4">
                  {newQuiz.questions.map((q, qi) => (
                    <div key={qi} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-500">Question {qi + 1}</p>
                        {newQuiz.questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setNewQuiz((d) => (d ? { ...d, questions: d.questions.filter((_, idx) => idx !== qi) } : d))
                            }
                            aria-label={`Remove question ${qi + 1}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                      <input
                        value={q.text}
                        maxLength={160}
                        onChange={(e) => setQ(qi, { text: e.target.value })}
                        placeholder="Write the question"
                        aria-label={`Question ${qi + 1}`}
                        className={`${inputClass} mt-1.5 bg-white`}
                      />
                      <p className="mb-1 mt-3 text-xs text-slate-500">Tick the correct answer.</p>
                      <div className="space-y-2">
                        {q.options.map((o, oi) => (
                          <label key={oi} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${qi}`}
                              checked={q.correct === oi}
                              onChange={() => setQ(qi, { correct: oi })}
                              aria-label={`Answer ${LETTERS[oi]} is correct`}
                              className="accent-brand-600"
                            />
                            <span className="w-4 text-xs font-semibold text-slate-500">{LETTERS[oi]}</span>
                            <input
                              value={o}
                              maxLength={80}
                              onChange={(e) => setOption(qi, oi, e.target.value)}
                              placeholder={`Answer ${LETTERS[oi]}${oi > 1 ? " (optional)" : ""}`}
                              aria-label={`Question ${qi + 1} answer ${LETTERS[oi]}`}
                              className={`${inputClass} bg-white`}
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {newQuiz.questions.length < 10 && (
                  <button
                    type="button"
                    onClick={() => setNewQuiz((d) => (d ? { ...d, questions: [...d.questions, blankQ()] } : d))}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
                  >
                    <Plus size={14} />
                    Add a question
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNewQuiz({ title: "", questions: [blankQ()] })}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
              >
                <Plus size={14} />
                Create a quiz
              </button>
            )}
          </Section>
        </div>

        <div className="space-y-5">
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
            hint={`Upload the notes and practice sheets as PDF files (up to ${MAX_PDF_MB} MB each). Students download them from the lesson page.`}
          >
            {notes.length === 0 ? (
              <p className="text-sm text-slate-500">No tutes yet.</p>
            ) : (
              <div className="space-y-3">
                {notes.map((n, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex gap-2">
                      <input
                        value={n.title}
                        maxLength={80}
                        onChange={(e) => setNote(i, { title: e.target.value })}
                        placeholder="Title, for example Photosynthesis tute"
                        aria-label={`Tute ${i + 1} title`}
                        className={inputClass}
                      />
                      <input
                        value={n.pages}
                        inputMode="numeric"
                        onChange={(e) => setNote(i, { pages: e.target.value })}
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

                    <div className="mt-2">
                      {n.fileUrl ? (
                        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
                          <FileText size={16} className="shrink-0" />
                          <span className="min-w-0 flex-1 truncate">{n.fileName}</span>
                          <span className="shrink-0 text-xs">{formatSize(n.size)}</span>
                          <label className="shrink-0 cursor-pointer text-xs font-semibold underline">
                            Replace
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="sr-only"
                              onChange={(e) => pickFile(i, e)}
                            />
                          </label>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-3 py-4 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50">
                          <Upload size={16} />
                          Choose a PDF
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="sr-only"
                            onChange={(e) => pickFile(i, e)}
                          />
                        </label>
                      )}
                    </div>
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
        </div>
      </div>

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
  const GRADES = useMyGrades();
  const { course = "", id } = useParams();
  const [params] = useSearchParams();
  const all = useTeacherLessons();

  const editing = id ? all.find((l) => l.id === Number(id) && l.course === course) : undefined;
  const monthParam = params.get("month") ?? "";
  const defaultMonth = MONTHS.includes(monthParam) ? monthParam : CURRENT_MONTH;
  const gradeParam = Number(params.get("grade"));
  const defaultGrade = GRADES.includes(gradeParam) ? gradeParam : GRADES[0];

  if (!teacher.classes.includes(course) || (id && !editing)) {
    return (
      <div className="space-y-4">
        <Link
          to="/teacher/subjects"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft size={16} /> Back to lessons
        </Link>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          We could not find this lesson. This is sample data, so lessons you added earlier disappear when the page is refreshed.
        </p>
      </div>
    );
  }

  return (
    <LessonForm
      key={id ?? "new"}
      course={course}
      editing={editing}
      defaultMonth={defaultMonth}
      defaultGrade={defaultGrade}
    />
  );
}
