import { useState } from "react";
import { CheckCircle2, ListChecks, RotateCcw, XCircle } from "lucide-react";
import type { Student } from "../data/studentStore";
import { quizStore, useQuizzes, type Quiz } from "../data/quizStore";

function QuizItem({ quiz, student }: { quiz: Quiz; student: Student }) {
  const mine = quiz.attempts.find((a) => a.studentId === student.id);
  const [taking, setTaking] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [answers, setAnswers] = useState<number[]>(() => quiz.questions.map(() => -1));
  const [error, setError] = useState("");

  function start() {
    setAnswers(quiz.questions.map(() => -1));
    setError("");
    setShowAnswers(false);
    setTaking(true);
  }

  function submit() {
    if (answers.includes(-1)) return setError("Please answer every question first.");
    quizStore.attempt(quiz.id, student.id, answers);
    setTaking(false);
  }

  const percent = mine ? Math.round((mine.score / Math.max(mine.total, 1)) * 100) : 0;

  return (
    <li className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">{quiz.title}</h3>
        <span className="text-xs text-slate-500">{quiz.questions.length} questions</span>
      </div>

      {!taking && !mine && (
        <button
          onClick={start}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <ListChecks size={16} />
          Start quiz
        </button>
      )}

      {taking && (
        <div className="mt-3 space-y-4">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          {quiz.questions.map((q, qi) => (
            <fieldset key={qi}>
              <legend className="text-sm font-medium">
                {qi + 1}. {q.text}
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, oi) => (
                  <label
                    key={oi}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                      answers[qi] === oi ? "border-brand-500 bg-brand-50 font-medium" : "border-slate-200 hover:border-brand-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`quiz-${quiz.id}-${qi}`}
                      checked={answers[qi] === oi}
                      onChange={() => {
                        setAnswers((rows) => rows.map((r, idx) => (idx === qi ? oi : r)));
                        setError("");
                      }}
                      className="accent-brand-600"
                    />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={submit}
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Finish quiz
            </button>
            <button onClick={() => setTaking(false)} className="text-sm font-medium text-slate-500 hover:underline">
              Cancel
            </button>
          </div>
        </div>
      )}

      {!taking && mine && (
        <div className="mt-3 rounded-xl bg-green-50 p-3 text-green-900">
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
            <button onClick={start} className="inline-flex items-center gap-1 underline">
              <RotateCcw size={12} />
              Try again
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
      <p className="text-sm text-slate-500">Pick one answer for each question. You can try again any time.</p>
      <ul className="mt-3 space-y-3">
        {list.map((q) => (
          <QuizItem key={q.id} quiz={q} student={student} />
        ))}
      </ul>
    </section>
  );
}
