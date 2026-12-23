import { useSyncExternalStore } from "react";

export interface QuizQuestion {
  text: string;
  options: string[];
  correct: number;
}

export interface QuizAttempt {
  studentId: number;
  score: number;
  total: number;
  answers: number[];
  at: string;
}

export interface Quiz {
  id: number;
  course: string;
  grade: number;
  month: string;
  title: string;
  questions: QuizQuestion[];
  attempts: QuizAttempt[];
  opensAt?: string;
  closesAt?: string;
  minutes?: number;
}

export type QuizInput = Omit<Quiz, "id" | "attempts">;

// While a real account is logged in, these changes are also sent to the server.
export type QuizChange =
  | { type: "refresh" }
  | { type: "add"; input: QuizInput }
  | { type: "remove"; id: number }
  | { type: "attempt"; id: number; answers: number[] };

let sync: ((change: QuizChange) => void) | null = null;

export function setQuizSync(fn: typeof sync) {
  sync = fn;
}

// Sample data only. Real quizzes come from the server.
const initial: Quiz[] = [
  {
    id: 1,
    course: "Science",
    grade: 8,
    month: "March 2027",
    title: "Forces and motion quiz",
    questions: [
      { text: "What do we call a push or a pull?", options: ["Force", "Heat", "Light", "Sound"], correct: 0 },
      { text: "Which force pulls objects towards the Earth?", options: ["Magnetism", "Gravity", "Friction", "Wind"], correct: 1 },
      { text: "Friction makes a moving object...", options: ["Speed up", "Float", "Slow down", "Glow"], correct: 2 },
    ],
    attempts: [],
  },
];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

let quizzes: Quiz[] = clone(initial);
let nextId = 2;
const listeners = new Set<() => void>();

function set(next: Quiz[]) {
  quizzes = next;
  listeners.forEach((l) => l());
}

export const quizStore = {
  reset() {
    if (sync) sync({ type: "refresh" });
    else set(clone(initial));
  },
  replace(list: Quiz[]) {
    set(list);
  },
  add(input: QuizInput) {
    set([...quizzes, { ...input, id: nextId++, attempts: [] }]);
    sync?.({ type: "add", input });
  },
  remove(id: number) {
    set(quizzes.filter((q) => q.id !== id));
    sync?.({ type: "remove", id });
  },
  attempt(id: number, studentId: number, answers: number[]) {
    set(
      quizzes.map((q) => {
        if (q.id !== id) return q;
        const score = q.questions.reduce((n, question, i) => n + (answers[i] === question.correct ? 1 : 0), 0);
        const entry: QuizAttempt = { studentId, score, total: q.questions.length, answers, at: new Date().toISOString() };
        const others = q.attempts.filter((a) => a.studentId !== studentId);
        return { ...q, attempts: [...others, entry] };
      })
    );
    sync?.({ type: "attempt", id, answers });
  },
};

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useQuizzes() {
  return useSyncExternalStore(subscribe, () => quizzes);
}
