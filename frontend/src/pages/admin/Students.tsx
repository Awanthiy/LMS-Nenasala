import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  UserPlus,
  KeyRound,
  Power,
  Wand2,
  Copy,
  Check,
  ShieldCheck,
  RefreshCw,
  Eye,
  BookOpen,
  ChevronDown,
  Users,
  UserCheck,
  UserX,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { generatePassword, validatePassword } from "../../utils/password";

type Status = "ACTIVE" | "INACTIVE";

interface Student {
  id: number;
  name: string;
  regNo: string;
  phone: string;
  course: string;
  status: Status;
  paid: boolean;
  joined: string;
}

type ModalState =
  | null
  | { kind: "add" }
  | { kind: "view"; id: number }
  | { kind: "reset"; student: Student }
  | { kind: "deactivate"; student: Student }
  | { kind: "credentials"; heading: string; name: string; regNo: string; password: string };

const REG_PREFIX = "NNS-2027-";
const courses = ["Web Development", "Graphic Design", "English", "Mathematics"];

// Sample data only. Real students will come from the API later.
const initialStudents: Student[] = [
  { id: 1, name: "Kavindu Perera", regNo: "NNS-2027-0001", phone: "0771234567", course: "Web Development", status: "ACTIVE", paid: false, joined: "05 Jan 2027" },
  { id: 2, name: "Nethmi Silva", regNo: "NNS-2027-0002", phone: "0712345678", course: "Web Development", status: "ACTIVE", paid: true, joined: "05 Jan 2027" },
  { id: 3, name: "Sahan Fernando", regNo: "NNS-2027-0003", phone: "0759876543", course: "Graphic Design", status: "ACTIVE", paid: false, joined: "12 Jan 2027" },
  { id: 4, name: "Dilini Jayasinghe", regNo: "NNS-2027-0004", phone: "0701122334", course: "Graphic Design", status: "INACTIVE", paid: false, joined: "12 Jan 2027" },
  { id: 5, name: "Ravindu Kumara", regNo: "NNS-2027-0005", phone: "0778899001", course: "English", status: "ACTIVE", paid: false, joined: "19 Jan 2027" },
  { id: 6, name: "Tharushi Wickrama", regNo: "NNS-2027-0006", phone: "0724455667", course: "English", status: "ACTIVE", paid: true, joined: "19 Jan 2027" },
  { id: 7, name: "Isuru Madushan", regNo: "NNS-2027-0007", phone: "0763344556", course: "Mathematics", status: "ACTIVE", paid: true, joined: "26 Jan 2027" },
  { id: 8, name: "Hansini Rathnayake", regNo: "NNS-2027-0008", phone: "0715566778", course: "Mathematics", status: "ACTIVE", paid: true, joined: "26 Jan 2027" },
];

function nextRegNo(list: Student[]) {
  const max = list.reduce((m, s) => Math.max(m, parseInt(s.regNo.slice(-4), 10) || 0), 0);
  return REG_PREFIX + String(max + 1).padStart(4, "0");
}

function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200";

function StatusBadge({ status }: { status: Status }) {
  return status === "ACTIVE" ? (
    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Active</span>
  ) : (
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Inactive</span>
  );
}

function PaymentBadge({ paid, active }: { paid: boolean; active: boolean }) {
  if (!active) return <span className="text-xs text-slate-400">-</span>;
  return paid ? (
    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Paid</span>
  ) : (
    <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">Unpaid</span>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tint,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tint: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold sm:text-3xl">{value}</p>
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={20} />
      </div>
    </div>
  );
}

function SelectBox({
  icon: Icon,
  value,
  onChange,
  label,
  children,
}: {
  icon: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
      >
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function EyeButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={`View ${name}`}
      title="View details"
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
    >
      <Eye size={16} />
    </button>
  );
}

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="pw" className="mb-1.5 block text-sm font-medium">
        Password
      </label>
      <div className="flex gap-2">
        <input
          id="pw"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          placeholder="At least 6 characters"
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => onChange(generatePassword())}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Wand2 size={15} />
          Generate
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">You will see this password only once after saving.</p>
    </div>
  );
}

function AddStudentForm({
  regNo,
  onCancel,
  onSave,
}: {
  regNo: string;
  onCancel: () => void;
  onSave: (data: { name: string; phone: string; course: string; password: string }) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [course, setCourse] = useState(courses[0]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const cleanPhone = phone.replace(/\s/g, "");
    if (name.trim().length < 2) return setError("Please enter the student's name.");
    if (!/^0\d{9}$/.test(cleanPhone)) return setError("Phone must be 10 digits, like 0771234567.");
    const pwError = validatePassword(password, regNo);
    if (pwError) return setError(pwError);
    onSave({ name: name.trim(), phone: cleanPhone, course, password });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Username (registration number)</label>
        <input value={regNo} readOnly className={`${inputClass} bg-slate-50 text-slate-600`} />
      </div>
      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
          Full name
        </label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
          Phone
        </label>
        <input
          id="phone"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0771234567"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="course" className="mb-1.5 block text-sm font-medium">
          Course
        </label>
        <select id="course" value={course} onChange={(e) => setCourse(e.target.value)} className={`${inputClass} bg-white`}>
          {courses.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <PasswordField value={password} onChange={setPassword} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          Create student
        </button>
      </div>
    </form>
  );
}

function ResetPasswordForm({
  student,
  onCancel,
  onSave,
}: {
  student: Student;
  onCancel: () => void;
  onSave: (password: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const pwError = validatePassword(password, student.regNo);
    if (pwError) return setError(pwError);
    onSave(password);
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        Set a new password for <span className="font-semibold">{student.name}</span> ({student.regNo}).
      </p>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <PasswordField value={password} onChange={setPassword} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          Save password
        </button>
      </div>
    </form>
  );
}

function CredentialsBox({
  name,
  regNo,
  password,
  onDone,
}: {
  name: string;
  regNo: string;
  password: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Username: ${regNo}\nPassword: ${password}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        This password will not be shown again. Write it down or copy it now.
      </div>
      <dl className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Student</dt>
          <dd className="font-medium">{name}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Username</dt>
          <dd className="font-mono font-semibold">{regNo}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Password</dt>
          <dd className="font-mono font-semibold">{password}</dd>
        </div>
      </dl>
      <div className="flex justify-end gap-2">
        <button
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button onClick={onDone} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          I have noted it
        </button>
      </div>
    </div>
  );
}

function DetailsBox({
  student,
  onReset,
  onToggle,
}: {
  student: Student;
  onReset: () => void;
  onToggle: () => void;
}) {
  const rows: [string, ReactNode][] = [
    ["Phone", student.phone],
    ["Course", student.course],
    ["Joined", student.joined],
    ["Payment (this month)", <PaymentBadge key="p" paid={student.paid} active={student.status === "ACTIVE"} />],
    ["Status", <StatusBadge key="s" status={student.status} />],
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-800">
          {student.name.charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{student.name}</p>
          <p className="font-mono text-sm font-semibold text-brand-700">{student.regNo}</p>
        </div>
      </div>

      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-3">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          onClick={onReset}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
        >
          <KeyRound size={16} />
          Reset password
        </button>
        <button
          onClick={onToggle}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold ${
            student.status === "ACTIVE"
              ? "border-red-200 text-red-700 hover:bg-red-50"
              : "border-green-300 text-green-700 hover:bg-green-50"
          }`}
        >
          <Power size={16} />
          {student.status === "ACTIVE" ? "Deactivate" : "Activate"}
        </button>
      </div>
    </div>
  );
}

export default function AdminStudents() {
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [query, setQuery] = useState(urlQuery);
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const matchesQuery = !q || s.name.toLowerCase().includes(q) || s.regNo.toLowerCase().includes(q);
      const matchesCourse = courseFilter === "ALL" || s.course === courseFilter;
      const matchesStatus = statusFilter === "ALL" || s.status === statusFilter;
      return matchesQuery && matchesCourse && matchesStatus;
    });
  }, [students, query, courseFilter, statusFilter]);

  const total = students.length;
  const activeCount = students.filter((s) => s.status === "ACTIVE").length;
  const inactiveCount = total - activeCount;
  const unpaidCount = students.filter((s) => s.status === "ACTIVE" && !s.paid).length;

  const viewStudent = modal?.kind === "view" ? students.find((s) => s.id === modal.id) : undefined;

  function refresh() {
    setRefreshing(true);
    setStudents(initialStudents);
    setQuery("");
    setCourseFilter("ALL");
    setStatusFilter("ALL");
    setTimeout(() => setRefreshing(false), 600);
  }

  function createStudent(data: { name: string; phone: string; course: string; password: string }) {
    const regNo = nextRegNo(students);
    setStudents((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: data.name,
        regNo,
        phone: data.phone,
        course: data.course,
        status: "ACTIVE",
        paid: false,
        joined: todayLabel(),
      },
    ]);
    setModal({ kind: "credentials", heading: "Student created", name: data.name, regNo, password: data.password });
  }

  function setStatus(id: number, status: Status) {
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  }

  function toggle(student: Student) {
    if (student.status === "ACTIVE") setModal({ kind: "deactivate", student });
    else setStatus(student.id, "ACTIVE");
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Manage student accounts
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            Sample data
          </span>
        </p>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            onClick={refresh}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:flex-none"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setModal({ kind: "add" })}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:flex-none"
          >
            <UserPlus size={16} />
            Add student
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Total students" value={total} icon={Users} tint="bg-brand-50 text-brand-700" />
        <Stat label="Active" value={activeCount} icon={UserCheck} tint="bg-green-50 text-green-700" />
        <Stat label="Inactive" value={inactiveCount} icon={UserX} tint="bg-slate-100 text-slate-600" />
        <Stat label="Unpaid this month" value={unpaidCount} icon={Wallet} tint="bg-red-50 text-red-700" />
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 md:grid-cols-[1fr_190px_230px]">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or registration number"
            aria-label="Search students"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <SelectBox icon={UserCheck} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
          <option value="ALL">All status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </SelectBox>
        <SelectBox icon={BookOpen} value={courseFilter} onChange={setCourseFilter} label="Filter by course">
          <option value="ALL">All courses</option>
          {courses.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectBox>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="py-14 text-center text-sm text-slate-500">No students match your search.</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                    {s.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.name}</p>
                    <p className="truncate text-xs font-semibold text-brand-700">{s.regNo}</p>
                    <p className="truncate text-xs text-slate-500">{s.course}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <StatusBadge status={s.status} />
                      <PaymentBadge paid={s.paid} active={s.status === "ACTIVE"} />
                    </div>
                  </div>
                  <EyeButton name={s.name} onClick={() => setModal({ kind: "view", id: s.id })} />
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Student ID</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5">Course</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                      <td className="px-5 py-4 font-semibold text-brand-700">{s.regNo}</td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{s.name}</p>
                        <p className="text-xs text-slate-400">Joined {s.joined}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{s.phone}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 text-slate-600">
                          <BookOpen size={15} className="text-brand-600" />
                          {s.course}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <PaymentBadge paid={s.paid} active={s.status === "ACTIVE"} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <EyeButton name={s.name} onClick={() => setModal({ kind: "view", id: s.id })} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Showing {filtered.length} of {total} students
        </p>
      </section>

      {modal?.kind === "add" && (
        <Modal title="Add student" onClose={() => setModal(null)}>
          <AddStudentForm regNo={nextRegNo(students)} onCancel={() => setModal(null)} onSave={createStudent} />
        </Modal>
      )}

      {modal?.kind === "view" && viewStudent && (
        <Modal title="Student details" onClose={() => setModal(null)}>
          <DetailsBox
            student={viewStudent}
            onReset={() => setModal({ kind: "reset", student: viewStudent })}
            onToggle={() => toggle(viewStudent)}
          />
        </Modal>
      )}

      {modal?.kind === "reset" && (
        <Modal title="Reset password" onClose={() => setModal(null)}>
          <ResetPasswordForm
            student={modal.student}
            onCancel={() => setModal(null)}
            onSave={(pw) =>
              setModal({
                kind: "credentials",
                heading: "Password updated",
                name: modal.student.name,
                regNo: modal.student.regNo,
                password: pw,
              })
            }
          />
        </Modal>
      )}

      {modal?.kind === "deactivate" && (
        <Modal title="Deactivate student" onClose={() => setModal(null)}>
          <p className="text-sm text-slate-600">
            <span className="font-semibold">{modal.student.name}</span> will no longer be able to log in. Their records are kept, and you can activate them again later.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setModal(null)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
              Cancel
            </button>
            <button
              onClick={() => {
                setStatus(modal.student.id, "INACTIVE");
                setModal(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Deactivate
            </button>
          </div>
        </Modal>
      )}

      {modal?.kind === "credentials" && (
        <Modal title={modal.heading} onClose={() => setModal(null)}>
          <CredentialsBox name={modal.name} regNo={modal.regNo} password={modal.password} onDone={() => setModal(null)} />
        </Modal>
      )}
    </div>
  );
}

