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
}

export type QuizInput = Omit<Quiz, "id" | "attempts">;

let quizzes: Quiz[] = [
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
let nextId = 2;
const listeners = new Set<() => void>();

function set(next: Quiz[]) {
  quizzes = next;
  listeners.forEach((l) => l());
}

export const quizStore = {
  add(input: QuizInput) {
    set([...quizzes, { ...input, id: nextId++, attempts: [] }]);
  },
  remove(id: number) {
    set(quizzes.filter((q) => q.id !== id));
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
  },
};

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useQuizzes() {
  return useSyncExternalStore(subscribe, () => quizzes);
}
