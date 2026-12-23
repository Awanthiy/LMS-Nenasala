import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, ListChecks, XCircle } from "lucide-react";
import type { Student } from "../data/studentStore";
import { api, TOKEN_KEY } from "../api/client";
import { quizStore, useQuizzes, type Quiz } from "../data/quizStore";

export function QuizItem({ quiz, student }: { quiz: Quiz; student: Student }) {
  const mine = quiz.attempts.find((a) => a.studentId === student.id);
  const [taking, setTaking] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [answers, setAnswers] = useState<number[]>(() => quiz.questions.map(() => -1));
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);
  const secondsLeft = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;

  useEffect(() => {
    if (!taking || !deadline) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [taking, deadline]);

  // Submit whatever has been answered when the time runs out.
  useEffect(() => {
    if (taking && deadline && now >= deadline) finish();
  }, [now]);

  const notOpen = Date.parse(quiz.opensAt ?? "") > Date.now();
  const closed = Date.parse(quiz.closesAt ?? "") < Date.now();

  async function start() {
    if (notOpen) return window.alert(`This quiz opens ${new Date(quiz.opensAt!).toLocaleString()}.`);
    if (closed) return window.alert("This quiz is closed.");
    if (!window.confirm("You have only ONE attempt. If you leave the quiz, you won't be able to do it again. Start now?")) return;
    try {
      if (sessionStorage.getItem(TOKEN_KEY)) await api(`/quizzes/${quiz.id}/start`, { method: "POST" });
    } catch (e) {
      return window.alert(e instanceof Error ? e.message : "Could not start the quiz.");
    }
    setAnswers(quiz.questions.map(() => -1));
    setError("");
    setShowAnswers(false);
    setCurrent(0);
    setNow(Date.now());
    setDeadline(quiz.minutes ? Date.now() + quiz.minutes * 60000 : 0);
    setTaking(true);
  }

  function finish() {
    quizStore.attempt(quiz.id, student.id, answers);
    setTaking(false);
  }

  function submit() {
    if (answers.includes(-1)) return setError("Please answer every question first.");
    finish();
  }

  const percent = mine ? Math.round((mine.score / Math.max(mine.total, 1)) * 100) : 0;

  return (
    <li className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">{quiz.title}</h3>
        <span className="text-xs text-slate-500">{quiz.questions.length} questions</span>
      </div>

      {!taking && !mine && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          One attempt only. If you leave the quiz, you won't be able to do it again.
        </p>
      )}

      {!taking && !mine && (
        <button
          onClick={start}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <ListChecks size={16} />
          Start quiz
        </button>
      )}

      {taking && quiz.questions[current] && createPortal(
        // Clicks stay inside the quiz, so a popup behind it is not closed by mistake.
        <div className="fixed inset-0 z-[100] flex flex-col bg-sky-50" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
          <header className="flex items-center justify-between gap-3 border-b border-sky-200 bg-sky-100 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <h2 className="truncate font-bold text-slate-900">{quiz.title}</h2>
              <p className="text-xs text-slate-500">
                {answers.filter((a) => a !== -1).length} of {quiz.questions.length} answered
              </p>
            </div>
            {deadline > 0 && (
              <p role="timer" className={`ml-auto rounded-lg px-3 py-2 text-sm font-bold tabular-nums ${secondsLeft <= 60 ? "bg-red-100 text-red-700" : "bg-white text-sky-800"}`}>
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
              </p>
            )}
            <button
              onClick={() => window.confirm("If you leave now, your answers are submitted and you can't do this quiz again. Leave?") && finish()}
              className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-sky-100"
            >
              Exit
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <nav aria-label="Questions" className="hidden shrink-0 border-b border-sky-200 bg-white p-4 md:block md:w-64 md:overflow-y-auto md:border-b-0 md:border-r">
              <p className="mb-3 hidden text-xs font-semibold uppercase text-slate-500 md:block">Questions</p>
              <div className="flex gap-2 overflow-x-auto md:grid md:grid-cols-4">
                {quiz.questions.map((_, n) => (
                  <button
                    key={n}
                    onClick={() => setCurrent(n)}
                    aria-current={n === current ? "step" : undefined}
                    className={`h-10 w-10 shrink-0 rounded-lg border text-sm font-semibold ${
                      n === current
                        ? "border-sky-500 bg-sky-500 text-white"
                        : answers[n] !== -1
                          ? "border-sky-300 bg-sky-100 text-sky-800"
                          : "border-sky-200 bg-white text-slate-600 hover:border-sky-400"
                    }`}
                  >
                    {n + 1}
                  </button>
                ))}
              </div>
            </nav>

            <main className="flex-1 overflow-y-auto p-4 sm:p-8">
              <div className="mx-auto max-w-2xl">
                <p className="text-sm font-semibold text-sky-700">
                  Question {current + 1} of {quiz.questions.length}
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{quiz.questions[current].text}</p>
                <div className="mt-5 space-y-3">
                  {quiz.questions[current].options.map((o, oi) => (
                    <label
                      key={`${current}-${oi}`}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 text-sm ${
                        answers[current] === oi ? "border-sky-500 bg-sky-100 font-medium" : "border-sky-200 bg-white hover:border-sky-400"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`quiz-${quiz.id}-${current}`}
                        checked={answers[current] === oi}
                        onChange={() => {
                          setAnswers((rows) => rows.map((r, idx) => (idx === current ? oi : r)));
                          setError("");
                        }}
                        className="accent-sky-500"
                      />
                      {o}
                    </label>
                  ))}
                </div>
                {error && (
                  <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}
              </div>
            </main>
          </div>

          <footer className="flex justify-between gap-3 border-t border-sky-200 bg-sky-100 px-4 py-3 sm:px-6">
            <button
              onClick={() => setCurrent(current - 1)}
              disabled={current === 0}
              className="rounded-xl border border-sky-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-sky-100 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => (current < quiz.questions.length - 1 ? setCurrent(current + 1) : submit())}
              className="rounded-xl bg-sky-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
            >
              {current < quiz.questions.length - 1 ? "Next" : "Finish quiz"}
            </button>
          </footer>
        </div>,
        document.body
      )}

      {!taking && mine && (
        <div className="mt-3 rounded-xl bg-green-50 p-3 text-green-900">
          <p role="status" className="mb-2 text-sm">
            {mine.answers.length > 0 ? "Your quiz has been submitted. You can't do this quiz again." : "You left this quiz, so you can't do it again."}
          </p>
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <CheckCircle2 size={17} className="shrink-0" />
              You scored {mine.score} out of {mine.total}
            </p>
            <span className="rounded-full bg-white px-3 py-1 text-sm font-bold">{percent}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
            <button onClick={() => setShowAnswers((s) => !s)} className="underline">
              {showAnswers ? "Hide answers" : "See my answers"}
            </button>
          </div>

          {showAnswers && (
            <ol className="mt-3 space-y-3 text-sm">
              {quiz.questions.map((q, qi) => {
                const chosen = mine.answers[qi];
                return (
                  <li key={qi} className="rounded-lg bg-white/70 p-3">
                    <p className="font-medium">
                      {qi + 1}. {q.text}
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {q.options.map((o, oi) => {
                        const right = oi === q.correct;
                        const wrong = oi === chosen && !right;
                        return (
                          <li
                            key={oi}
                            className={`flex items-center gap-2 rounded-md px-2 py-1 ${
                              right ? "bg-green-100 text-green-900" : wrong ? "bg-red-100 text-red-800" : "text-slate-600"
                            }`}
                          >
                            {right ? <CheckCircle2 size={14} /> : wrong ? <XCircle size={14} /> : <span className="w-3.5" />}
                            {o}
                            {oi === chosen && <span className="ml-auto text-xs">Your answer</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </li>
  );
}

export function QuizCard({ student, course, month }: { student: Student; course: string; month: string }) {
  const all = useQuizzes();
  const list = all.filter((q) => q.course === course && q.month === month && String(q.grade) === String(student.grade));
  if (list.length === 0) return null;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-bold">
        <ListChecks size={18} className="text-brand-600" />
        Quiz
      </h2>
      <p className="text-sm text-slate-500">Pick one answer for each question. You have one attempt.</p>
      <ul className="mt-3 space-y-3">
        {list.map((q) => (
          <QuizItem key={q.id} quiz={q} student={student} />
        ))}
      </ul>
    </section>
  );
}
