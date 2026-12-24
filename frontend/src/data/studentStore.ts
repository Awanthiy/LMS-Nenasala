import { useSyncExternalStore } from "react";
import { activityStore } from "./activityStore";

export type Status = "ACTIVE" | "INACTIVE";
export type PayStatus = "PAID" | "UNPAID" | "UPCOMING";
export type PayMethod = "CASH" | "BANK_TRANSFER" | "OTHER";

export interface Course {
  name: string;
  fee: number;
}

export interface MonthPayment {
  month: string;
  amount: number;
  status: PayStatus;
  date?: string;
  method?: PayMethod;
  reference?: string;
  recordedBy?: string;
  recordedAt?: string;
}

export interface PaymentItem extends MonthPayment {
  course: string;
}

export interface Enrollment {
  course: string;
  payments: MonthPayment[];
}

export interface Student {
  id: number;
  name: string;
  regNo: string;
  phone: string;
  batch: string;
  grade: number;
  status: Status;
  joined: string;
  guardianName: string;
  guardianPhone: string;
  lastLogin: string | null;
  photo?: string;
  notes: string;
  enrollments: Enrollment[];
}

export interface StudentInput {
  grade?: number;
  regNo?: string;
  photo?: string;
  name: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
}

export interface PaidDetails {
  amount: number;
  date: string;
  method: PayMethod;
  reference: string;
}

// One line in the payment log: who recorded a payment, or who voided it and why.
export interface PaymentLogEntry {
  id: number;
  at: string;
  action: "PAID" | "VOIDED";
  studentId: number;
  studentName: string;
  regNo: string;
  course: string;
  month: string;
  amount: number;
  method?: PayMethod;
  reference?: string;
  reason?: string;
  by: string;
  originalBy?: string;
}

export const courses: Course[] = [
  { name: "Science", fee: 3000 },
  { name: "Mathematics", fee: 3000 },
  { name: "Tamil", fee: 2000 },
  { name: "English", fee: 2500 },
];

export const courseNames = courses.map((c) => c.name);

export function feeOf(name: string) {
  return courses.find((c) => c.name === name)?.fee ?? 0;
}

export const methodLabels: Record<PayMethod, string> = {
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
  OTHER: "Other",
};

const REG_PREFIX = "NNS-2027-";
const BATCH = "2027-A";
// The month the Nenasala started using this system ("YYYY-MM"). Months before it are not listed.
const START_MONTH = "2026-12";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const labelOf = (index: number) => `${MONTH_NAMES[index % 12]} ${Math.floor(index / 12)}`;

// Months are counted in UTC so they always match the server.
const today = new Date();
const thisIndex = today.getUTCFullYear() * 12 + today.getUTCMonth();
const [startYear, startMonth] = START_MONTH.split("-").map(Number);
const startIndex = Math.min(startYear * 12 + (startMonth - 1), thisIndex);
const lastIndex = Math.max(thisIndex + 1, startIndex + 3); // always list the next month, and at least four months

export const MONTHS = Array.from({ length: lastIndex - startIndex + 1 }, (_, i) => labelOf(startIndex + i));
export const CURRENT_MONTH = labelOf(thisIndex);
export const NEXT_MONTH = labelOf(thisIndex + 1);

export const GRADES: number[] = [6, 7, 8, 9, 10, 11, 12, 13];

// Sample grades. Real grades will come from the API later.
const GRADE_BY_ID: Record<number, number> = { 1: 8, 2: 8, 3: 9, 4: 7, 5: 10, 6: 6, 7: 9, 8: 11 };

// ---------- helpers ----------
export function money(n: number) {
  return `LKR ${n.toLocaleString("en-US")}`;
}

export function todayISO() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtDate(iso?: string) {
  if (!iso) return "-";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function outstandingItems(s: Student): PaymentItem[] {
  return s.enrollments.flatMap((e) =>
    e.payments.filter((p) => p.status === "UNPAID").map((p) => ({ ...p, course: e.course }))
  );
}

export function paidItems(s: Student): PaymentItem[] {
  return s.enrollments
    .flatMap((e) => e.payments.filter((p) => p.status === "PAID").map((p) => ({ ...p, course: e.course })))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export function thisMonthSummary(s: Student) {
  const total = s.enrollments.length;
  const unpaid = s.enrollments.filter((e) =>
    e.payments.some((p) => p.month === CURRENT_MONTH && p.status === "UNPAID")
  ).length;
  return { total, unpaid };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// ---------- sample data (replaced by the API later) ----------
function paid(month: string, amount: number, date: string, method: PayMethod, reference?: string): MonthPayment {
  return { month, amount, status: "PAID", date, method, reference };
}
function unpaid(month: string, amount: number): MonthPayment {
  return { month, amount, status: "UNPAID" };
}
function upcoming(month: string, amount: number): MonthPayment {
  return { month, amount, status: "UPCOMING" };
}

function enroll(course: string, pays: [boolean, boolean, boolean]): Enrollment {
  const fee = feeOf(course);
  return {
    course,
    payments: [
      pays[0] ? paid(MONTHS[0], fee, "2027-01-05", "CASH") : unpaid(MONTHS[0], fee),
      pays[1] ? paid(MONTHS[1], fee, "2027-02-05", "BANK_TRANSFER", "BT-1042") : unpaid(MONTHS[1], fee),
      pays[2] ? paid(MONTHS[2], fee, "2027-03-05", "CASH") : unpaid(MONTHS[2], fee),
      upcoming(MONTHS[3], fee),
    ],
  };
}

function newEnrollment(course: string): Enrollment {
  const fee = feeOf(course);
  return { course, payments: [unpaid(CURRENT_MONTH, fee), upcoming(MONTHS[3], fee)] };
}

function make(
  id: number,
  name: string,
  phone: string,
  joined: string,
  guardianName: string,
  guardianPhone: string,
  enrollments: Enrollment[],
  status: Status = "ACTIVE",
  lastLogin: string | null = null
): Student {
  return {
    id,
    name,
    regNo: REG_PREFIX + String(id).padStart(4, "0"),
    grade: GRADE_BY_ID[id] ?? 8,
    phone,
    batch: BATCH,
    status,
    joined,
    guardianName,
    guardianPhone,
    lastLogin,
    notes: "",
    enrollments,
  };
}

const initial: Student[] = [
  make(1, "Kavindu Perera", "0771234567", "2027-01-05", "Sunil Perera", "0771112233",
    [enroll("Science", [true, true, false]), enroll("Mathematics", [true, true, false])], "ACTIVE", "2027-03-10T16:20:00"),
  make(2, "Nethmi Silva", "0712345678", "2027-01-05", "Kamani Silva", "0712223344",
    [enroll("Science", [true, true, true]), enroll("Tamil", [true, true, true])], "ACTIVE", "2027-03-12T09:05:00"),
  make(3, "Sahan Fernando", "0759876543", "2027-01-12", "Nimal Fernando", "0753334455",
    [enroll("Mathematics", [true, false, false]), enroll("English", [true, true, true])]),
  make(4, "Dilini Jayasinghe", "0701122334", "2027-01-12", "Chaminda Jayasinghe", "0704445566",
    [enroll("Science", [true, true, false]), enroll("Mathematics", [true, true, false]), enroll("Tamil", [true, true, false])], "INACTIVE"),
  make(5, "Ravindu Kumara", "0778899001", "2027-01-19", "Anoma Kumara", "0775556677",
    [enroll("English", [true, true, false])], "ACTIVE", "2027-03-08T18:40:00"),
  make(6, "Tharushi Wickrama", "0724455667", "2027-01-19", "Priyanka Wickrama", "0726667788",
    [enroll("English", [true, true, true]), enroll("Tamil", [true, true, true])], "ACTIVE", "2027-03-11T20:15:00"),
  make(7, "Isuru Madushan", "0763344556", "2027-01-26", "Lalith Madushan", "0767778899",
    [enroll("Mathematics", [true, true, true]), enroll("Science", [true, true, true]), enroll("English", [true, true, true])]),
  make(8, "Hansini Rathnayake", "0715566778", "2027-01-26", "Malini Rathnayake", "0718889900",
    [enroll("Mathematics", [true, true, true])], "ACTIVE", "2027-03-09T17:30:00"),
];

// ---------- backend sync ----------
// While a real account is logged in, every change below is also sent to the server.
export type StudentChange =
  | { type: "edit"; id: number; body: Record<string, unknown> }
  | { type: "enroll" | "unenroll"; id: number; course: string }
  | { type: "pay"; id: number; course: string; month: string; details: PaidDetails }
  | { type: "void"; id: number; course: string; month: string; reason: string }
  | { type: "refresh" };

let sync: ((change: StudentChange) => void) | null = null;

export function setStudentSync(fn: typeof sync) {
  sync = fn;
}

// ---------- tiny in-memory store ----------
let state: Student[] = clone(initial);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function commit(next: Student[]) {
  state = next;
  listeners.forEach((l) => l());
}

function patch(id: number, fn: (s: Student) => Student) {
  commit(state.map((s) => (s.id === id ? fn(s) : s)));
}

function patchPayment(id: number, course: string, month: string, fn: (p: MonthPayment) => MonthPayment) {
  patch(id, (s) => ({
    ...s,
    enrollments: s.enrollments.map((e) =>
      e.course === course
        ? { ...e, payments: e.payments.map((p) => (p.month === month ? fn(p) : p)) }
        : e
    ),
  }));
}

function nextRegNo() {
  const max = state.reduce((m, s) => s.regNo.startsWith(REG_PREFIX) ? Math.max(m, parseInt(s.regNo.slice(-4), 10) || 0) : m, 0);
  return REG_PREFIX + String(max + 1).padStart(4, "0");
}

// ---------- payment log (who recorded or voided a payment) ----------
// The layouts call setCurrentActor() with the logged-in user. With the backend, the server reads this from the login token instead.
let actor = "Unknown";
let paymentLog: PaymentLogEntry[] = [];
let logSeq = 0;
const logListeners = new Set<() => void>();

export function setCurrentActor(name: string) {
  actor = name;
}

function subscribeLog(listener: () => void) {
  logListeners.add(listener);
  return () => {
    logListeners.delete(listener);
  };
}

function getLogSnapshot() {
  return paymentLog;
}

function addLog(entry: Omit<PaymentLogEntry, "id" | "at" | "by">) {
  logSeq += 1;
  paymentLog = [{ ...entry, id: logSeq, at: new Date().toISOString(), by: actor }, ...paymentLog];
  if (entry.action === "PAID") {
    activityStore.add(
      "PAYMENT",
      `Payment recorded for ${entry.studentName}: ${entry.course} (${entry.month}), ${money(entry.amount)}`,
      `/admin/students/${entry.studentId}`,
    );
  }
  logListeners.forEach((l) => l());
}

function findPayment(id: number, course: string, month: string) {
  const student = state.find((s) => s.id === id);
  const payment = student?.enrollments.find((e) => e.course === course)?.payments.find((p) => p.month === month);
  return { student, payment };
}

export const studentStore = {
  nextRegNo,

  regNoTaken(regNo: string) {
    const wanted = regNo.trim().toLowerCase();
    return state.some((s) => s.regNo.toLowerCase() === wanted);
  },

  reset() {
    if (sync) sync({ type: "refresh" });
    else commit(clone(initial));
  },

  // Used when the list comes from the backend.
  replace(list: Student[]) {
    commit(list);
  },

  insert(student: Student) {
    commit([...state.filter((s) => s.id !== student.id), student]);
    activityStore.add("STUDENT", `New student registered: ${student.name} (${student.regNo})`, `/admin/students/${student.id}`);
  },

  add(input: StudentInput, classes: string[]): Student {
    const student: Student = {
      id: Date.now(),
      name: input.name,
      regNo: input.regNo?.trim() || nextRegNo(),
      photo: input.photo,
      grade: input.grade ?? 8,
      phone: input.phone,
      batch: BATCH,
      status: "ACTIVE",
      joined: todayISO(),
      guardianName: input.guardianName,
      guardianPhone: input.guardianPhone,
      lastLogin: null,
      notes: "",
      enrollments: classes.map(newEnrollment),
    };
    commit([...state, student]);
    activityStore.add("STUDENT", `New student registered: ${student.name} (${student.regNo})`, `/admin/students/${student.id}`);
    return student;
  },

  update(id: number, input: StudentInput) {
    patch(id, (s) => ({
      ...s,
      name: input.name,
      phone: input.phone,
      grade: input.grade ?? s.grade,
      photo: "photo" in input ? input.photo : s.photo,
      guardianName: input.guardianName,
      guardianPhone: input.guardianPhone,
    }));
    const { name, phone, grade, guardianName, guardianPhone } = input;
    const photo = "photo" in input ? { photo: input.photo ?? null } : {};
    sync?.({ type: "edit", id, body: { name, phone, grade, guardianName, guardianPhone, ...photo } });
  },

  setPassword(id: number, password: string) {
    sync?.({ type: "edit", id, body: { password } });
  },

  setStatus(id: number, status: Status) {
    patch(id, (s) => ({ ...s, status }));
    sync?.({ type: "edit", id, body: { status } });
  },

  setNotes(id: number, notes: string) {
    patch(id, (s) => ({ ...s, notes }));
    sync?.({ type: "edit", id, body: { notes } });
  },

  enroll(id: number, course: string) {
    patch(id, (s) =>
      s.enrollments.some((e) => e.course === course)
        ? s
        : { ...s, enrollments: [...s.enrollments, newEnrollment(course)] }
    );
    sync?.({ type: "enroll", id, course });
  },

  unenroll(id: number, course: string) {
    patch(id, (s) => ({ ...s, enrollments: s.enrollments.filter((e) => e.course !== course) }));
    sync?.({ type: "unenroll", id, course });
  },

  markPaid(id: number, course: string, month: string, d: PaidDetails) {
    const { student } = findPayment(id, course, month);
    const recordedAt = new Date().toISOString();
    sync?.({ type: "pay", id, course, month, details: d });
    patchPayment(id, course, month, (p) => ({
      ...p,
      status: "PAID",
      amount: d.amount,
      date: d.date,
      method: d.method,
      reference: d.reference || undefined,
      recordedBy: actor,
      recordedAt,
    }));
    if (student) {
      addLog({
        action: "PAID",
        studentId: student.id,
        studentName: student.name,
        regNo: student.regNo,
        course,
        month,
        amount: d.amount,
        method: d.method,
        reference: d.reference || undefined,
      });
    }
  },

  // The original payment is kept in the payment log (with the reason), then the month goes back to unpaid.
  markUnpaid(id: number, course: string, month: string, reason = "") {
    const { student, payment } = findPayment(id, course, month);
    if (student && payment && payment.status === "PAID") {
      sync?.({ type: "void", id, course, month, reason });
      addLog({
        action: "VOIDED",
        studentId: student.id,
        studentName: student.name,
        regNo: student.regNo,
        course,
        month,
        amount: payment.amount,
        method: payment.method,
        reference: payment.reference,
        reason: reason.trim() || "No reason given",
        originalBy: payment.recordedBy,
      });
    }
    patchPayment(id, course, month, (p) => ({ month: p.month, amount: p.amount, status: "UNPAID" }));
  },
};

export function replacePaymentLog(list: PaymentLogEntry[]) {
  paymentLog = list;
  logListeners.forEach((l) => l());
}

export function useStudents() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function usePaymentLog() {
  return useSyncExternalStore(subscribeLog, getLogSnapshot, getLogSnapshot);
}

export function getStudents() {
  return state;
}

