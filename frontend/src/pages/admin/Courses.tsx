import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  RefreshCw,
  Eye,
  Archive,
  BookOpen,
  Users,
  UserRound,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  X,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/Modal";
import { CourseBadge, CourseForm } from "../../components/CourseParts";
import { money, useStudents } from "../../data/studentStore";
import { useTeachers } from "../../data/teacherStore";
import { courseStore, useCourses, type CourseRecord } from "../../data/courseStore";

// Sample data only. Set to false once this page is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = false;

const PAGE_SIZE = 10;

type SortKey = "name" | "fee" | "students";
type SortDir = "asc" | "desc";
type ModalState = null | { kind: "add" };

interface Row extends CourseRecord {
  studentCount: number;
  teacherNames: string[];
}

function Stat({
  label,
  value,
  icon: Icon,
  iconTint,
  valueTint = "text-slate-900",
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  iconTint: string;
  valueTint?: string;
}) {
  return (
    <div className="flex items-start justify-between bg-white p-4 sm:p-5">
      <div>
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <p className={`mt-1.5 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl ${valueTint}`}>{value}</p>
      </div>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTint}`}>
        <Icon size={18} />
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
  const active = value !== "ALL";
  return (
    <div className="relative">
      <Icon
        size={15}
        className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${active ? "text-brand-600" : "text-slate-400"}`}
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`h-10 w-full appearance-none rounded-lg border pl-9 pr-8 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 ${
          active
            ? "border-brand-300 bg-brand-50/60 font-medium text-brand-800"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
        }`}
      >
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function ViewLink({ id, name }: { id: number; name: string }) {
  return (
    <Link
      to={`/admin/courses/${id}`}
      aria-label={`View ${name}`}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
    >
      <Eye size={14} />
      View
    </Link>
  );
}

function TeacherText({ row }: { row: Row }) {
  if (row.teacherNames.length > 0) return <span className="text-slate-600">{row.teacherNames.join(", ")}</span>;
  if (row.archived) return <span className="text-slate-300">&mdash;</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
      No teacher
    </span>
  );
}

function SortHeader({
  label,
  active,
  dir,
  onClick,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
}) {
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      onClick={onClick}
      aria-label={`Sort by ${label.toLowerCase()}`}
      className={`inline-flex items-center gap-1.5 transition hover:text-slate-900 ${active ? "text-slate-900" : ""}`}
    >
      {label}
      <Icon size={13} className={active ? "text-brand-600" : "text-slate-400"} />
    </button>
  );
}

function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const list = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export default function AdminCourses() {
  const navigate = useNavigate();
  const courseList = useCourses();
  const students = useStudents();
  const teachers = useTeachers();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, sortKey, sortDir]);

  const rows: Row[] = useMemo(
    () =>
      courseList.map((c) => ({
        ...c,
        studentCount: students.filter((s) => s.status === "ACTIVE" && s.enrollments.some((e) => e.course === c.name)).length,
        teacherNames: teachers.filter((t) => t.status === "ACTIVE" && t.classes.includes(c.name)).map((t) => t.name),
      })),
    [courseList, students, teachers]
  );

  const hasFilters = query.trim() !== "" || statusFilter !== "ALL";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesQuery = !q || r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || (statusFilter === "ACTIVE" ? !r.archived : r.archived);
      return matchesQuery && matchesStatus;
    });
  }, [rows, query, statusFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const list = [...filtered];
    list.sort((a, b) => {
      const result =
        sortKey === "name" ? a.name.localeCompare(b.name) : sortKey === "fee" ? a.fee - b.fee : a.studentCount - b.studentCount;
      return sortDir === "asc" ? result : -result;
    });
    return list;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = sorted.slice(start, start + PAGE_SIZE);
  const from = sorted.length === 0 ? 0 : start + 1;
  const to = start + pageRows.length;

  const activeRows = rows.filter((r) => !r.archived);
  const archivedCount = rows.length - activeRows.length;
  const enrolled = activeRows.reduce((sum, r) => sum + r.studentCount, 0);
  const withoutTeacher = activeRows.filter((r) => r.teacherNames.length === 0).length;
  const total = rows.length;

  function clearFilters() {
    setQuery("");
    setStatusFilter("ALL");
  }

  function toggleSort(key: SortKey) {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else {
      setSortKey(null);
      setSortDir("asc");
    }
  }

  function refresh() {
    setRefreshing(true);
    courseStore.reset();
    clearFilters();
    setSortKey(null);
    setSortDir("asc");
    setTimeout(() => setRefreshing(false), 600);
  }

  const openCourse = (id: number) => navigate(`/admin/courses/${id}`);

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="sr-only">Courses</h1>
            {IS_SAMPLE_DATA && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">Manage courses, monthly fees and who teaches them.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            onClick={refresh}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 sm:flex-none"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => navigate("/admin/courses/new")}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 sm:flex-none"
          >
            <Plus size={15} />
            Add course
          </button>
        </div>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        <Stat label="Active courses" value={activeRows.length} icon={BookOpen} iconTint="bg-brand-50 text-brand-700" />
        <Stat label="Archived" value={archivedCount} icon={Archive} iconTint="bg-slate-100 text-slate-500" />
        <Stat label="Students enrolled" value={enrolled} icon={Users} iconTint="bg-emerald-50 text-emerald-600" />
        <Stat
          label="Without teacher"
          value={withoutTeacher}
          icon={UserRound}
          iconTint={withoutTeacher > 0 ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-500"}
          valueTint={withoutTeacher > 0 ? "text-rose-600" : "text-slate-900"}
        />
      </div>

      {/* Table card */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Toolbar */}
        <div className="grid gap-3 border-b border-slate-200 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_190px]">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by course name or description"
              aria-label="Search courses"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <SelectBox icon={BookOpen} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
            <option value="ALL">All courses</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </SelectBox>
        </div>

        {sorted.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Search size={20} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">No courses found</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              {hasFilters
                ? "Nothing matches your search or filters. Try a different name or clear the filters."
                : "Add your first course to get started."}
            </p>
            {hasFilters ? (
              <button
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : (
              <button
                onClick={() => navigate("/admin/courses/new")}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
              >
                <Plus size={15} />
                Add course
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile list */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {pageRows.map((r) => (
                <li
                  key={r.id}
                  onClick={() => openCourse(r.id)}
                  className="flex cursor-pointer items-start gap-3 px-4 py-4 transition hover:bg-slate-50"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <BookOpen size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{r.name}</p>
                        <p className="text-xs font-medium text-slate-700">{money(r.fee)} / month</p>
                      </div>
                      <CourseBadge archived={r.archived} />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {r.studentCount} {r.studentCount === 1 ? "student" : "students"}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs">
                        <TeacherText row={r} />
                      </span>
                      <ViewLink id={r.id} name={r.name} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3">
                      <SortHeader label="Course" active={sortKey === "name"} dir={sortDir} onClick={() => toggleSort("name")} />
                    </th>
                    <th className="px-5 py-3">
                      <SortHeader label="Monthly fee" active={sortKey === "fee"} dir={sortDir} onClick={() => toggleSort("fee")} />
                    </th>
                    <th className="px-5 py-3">Teachers</th>
                    <th className="px-5 py-3">
                      <SortHeader
                        label="Students"
                        active={sortKey === "students"}
                        dir={sortDir}
                        onClick={() => toggleSort("students")}
                      />
                    </th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((r) => (
                    <tr
                      key={r.id}
                      tabIndex={0}
                      onClick={() => openCourse(r.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openCourse(r.id);
                      }}
                      className="cursor-pointer transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                            <BookOpen size={17} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{r.name}</p>
                            <p className="max-w-xs truncate text-xs text-slate-500">{r.description || "No description"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium tabular-nums text-slate-900">{money(r.fee)}</td>
                      <td className="px-5 py-3.5">
                        <TeacherText row={r} />
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-slate-600">{r.studentCount}</td>
                      <td className="px-5 py-3.5">
                        <CourseBadge archived={r.archived} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end">
                          <ViewLink id={r.id} name={r.name} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Footer */}
        {sorted.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-500 sm:px-5">
            <p>
              Showing{" "}
              <span className="font-medium text-slate-700">
                {from}&ndash;{to}
              </span>{" "}
              of <span className="font-medium text-slate-700">{sorted.length}</span>{" "}
              {sorted.length === 1 ? "course" : "courses"}
              {sorted.length !== total ? ` (${total} in total)` : ""}
            </p>

            <div className="flex items-center gap-3">
              {hasFilters && (
                <button onClick={clearFilters} className="font-medium text-brand-700 hover:underline">
                  Clear filters
                </button>
              )}
              {totalPages > 1 && (
                <nav className="flex items-center gap-1" aria-label="Pagination">
                  <button
                    onClick={() => setPage(safePage - 1)}
                    disabled={safePage === 1}
                    aria-label="Previous page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {pageWindow(safePage, totalPages).map((p, i) =>
                    p === "gap" ? (
                      <span key={`gap-${i}`} className="px-1 text-slate-400">
                        &hellip;
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        aria-current={p === safePage ? "page" : undefined}
                        className={`h-8 min-w-8 rounded-lg px-2 text-sm font-medium transition ${
                          p === safePage ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-white hover:shadow-sm"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() => setPage(safePage + 1)}
                    disabled={safePage === totalPages}
                    aria-label="Next page"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={15} />
                  </button>
                </nav>
              )}
            </div>
          </div>
        )}
      </section>

      {modal?.kind === "add" && (
        <Modal title="Add course" onClose={() => setModal(null)}>
          <CourseForm
            onCancel={() => setModal(null)}
            onSave={(name, input) => {
              courseStore.add(name, input);
              setModal(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
