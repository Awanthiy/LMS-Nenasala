import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  UserPlus,
  RefreshCw,
  Eye,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Users,
  UserCheck,
  UserX,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Modal } from "../../components/Modal";

import {
  StatusBadge,
  StudentForm,
  CredentialsBox,
  type StudentFormValues,
} from "../../components/StudentParts";

import {
  CURRENT_MONTH,
  courseNames,
  fmtDate,
  studentStore,
  thisMonthSummary,
  useStudents,
} from "../../data/studentStore";

const IS_SAMPLE_DATA = true;

const PAGE_SIZE = 10;

type ModalState =
  | null
  | { kind: "add" }
  | {
      kind: "credentials";
      name: string;
      regNo: string;
      password: string;
    };

type SortKey = "name" | "joined";
type SortDir = "asc" | "desc";

type StudentRow = ReturnType<typeof useStudents>[number];

/* ------------------------------------------------------------------ */
/* Payment info                                                        */
/* ------------------------------------------------------------------ */

type PaymentInfo =
  | { kind: "none" }
  | { kind: "paid" }
  | { kind: "unpaid"; count: number; courses: string[] };

function paymentInfo(s: StudentRow): PaymentInfo {
  const sum = thisMonthSummary(s);

  if (s.status !== "ACTIVE" || sum.total === 0) {
    return { kind: "none" };
  }

  if (sum.unpaid === 0) {
    return { kind: "paid" };
  }

  const courses = s.enrollments
    .filter((e) =>
      e.payments.some(
        (p) =>
          p.month === CURRENT_MONTH &&
          p.status === "UNPAID"
      )
    )
    .map((e) => e.course);

  return {
    kind: "unpaid",
    count: sum.unpaid,
    courses,
  };
}

function PaymentLabel({
  info,
}: {
  info: PaymentInfo;
}) {
  if (info.kind === "none") {
    return (
      <span className="text-slate-400">
        -
      </span>
    );
  }

  if (info.kind === "paid") {
    return (
      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
        Paid
      </span>
    );
  }

  return (
    <span
      title={
        info.courses.length > 0
          ? `${info.courses.join(", ")} unpaid`
          : "Unpaid"
      }
      className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700"
    >
      Unpaid ({info.count})
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Stat card                                                           */
/* ------------------------------------------------------------------ */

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
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <p className="mt-2 text-2xl font-bold sm:text-3xl">
          {value}
        </p>
      </div>

      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}
      >
        <Icon size={20} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Select box                                                          */
/* ------------------------------------------------------------------ */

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
      <Icon
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
      >
        {children}
      </select>

      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* View student button                                                 */
/* ------------------------------------------------------------------ */

function EyeLink({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  return (
    <Link
      to={`/office/students/${id}`}
      aria-label={`View ${name}`}
      title="View details"
      onClick={(e) => e.stopPropagation()}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
    >
      <Eye size={16} />
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Course chips                                                        */
/* ------------------------------------------------------------------ */

function CourseChips({
  names,
}: {
  names: string[];
}) {
  if (names.length === 0) {
    return (
      <span className="text-xs text-slate-400">
        No classes
      </span>
    );
  }

  const shown = names.slice(0, 2);
  const hidden = names.slice(2);

  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((n) => (
        <span
          key={n}
          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
        >
          {n}
        </span>
      ))}

      {hidden.length > 0 && (
        <span
          title={hidden.join(", ")}
          className="cursor-default rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500"
        >
          +{hidden.length}
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sort header                                                         */
/* ------------------------------------------------------------------ */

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
  const Icon = !active
    ? ArrowUpDown
    : dir === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 uppercase tracking-wider transition hover:text-slate-800 ${
        active ? "text-slate-800" : ""
      }`}
    >
      {label}
      <Icon size={13} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Office Students Page                                                */
/* ------------------------------------------------------------------ */

export default function OfficeStudents() {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const urlQuery = searchParams.get("q") ?? "";

  const students = useStudents();

  const [query, setQuery] = useState(urlQuery);

  const [courseFilter, setCourseFilter] =
    useState("ALL");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [paymentFilter, setPaymentFilter] =
    useState("ALL");

  const [sortKey, setSortKey] =
    useState<SortKey | null>(null);

  const [sortDir, setSortDir] =
    useState<SortDir>("asc");

  const [page, setPage] = useState(1);

  const [modal, setModal] =
    useState<ModalState>(null);

  const [refreshing, setRefreshing] =
    useState(false);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    setPage(1);
  }, [
    query,
    courseFilter,
    statusFilter,
    paymentFilter,
    sortKey,
    sortDir,
  ]);

  const hasFilters =
    query.trim() !== "" ||
    courseFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    paymentFilter !== "ALL";

  /* ---------------------------------------------------------------- */
  /* Filter                                                            */
  /* ---------------------------------------------------------------- */

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return students.filter((s) => {
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.regNo.toLowerCase().includes(q);

      const matchesCourse =
        courseFilter === "ALL" ||
        s.enrollments.some(
          (e) => e.course === courseFilter
        );

      const matchesStatus =
        statusFilter === "ALL" ||
        s.status === statusFilter;

      const kind = paymentInfo(s).kind;

      const matchesPayment =
        paymentFilter === "ALL" ||
        (paymentFilter === "PAID" &&
          kind === "paid") ||
        (paymentFilter === "UNPAID" &&
          kind === "unpaid");

      return (
        matchesQuery &&
        matchesCourse &&
        matchesStatus &&
        matchesPayment
      );
    });
  }, [
    students,
    query,
    courseFilter,
    statusFilter,
    paymentFilter,
  ]);

  /* ---------------------------------------------------------------- */
  /* Sorting                                                           */
  /* ---------------------------------------------------------------- */

  const sorted = useMemo(() => {
    if (!sortKey) {
      return filtered;
    }

    const list = [...filtered];

    list.sort((a, b) => {
      const result =
        sortKey === "name"
          ? a.name.localeCompare(b.name)
          : new Date(a.joined).getTime() -
            new Date(b.joined).getTime();

      return sortDir === "asc"
        ? result
        : -result;
    });

    return list;
  }, [
    filtered,
    sortKey,
    sortDir,
  ]);

  /* ---------------------------------------------------------------- */
  /* Pagination                                                        */
  /* ---------------------------------------------------------------- */

  const totalPages = Math.max(
    1,
    Math.ceil(sorted.length / PAGE_SIZE)
  );

  const safePage = Math.min(
    page,
    totalPages
  );

  const start =
    (safePage - 1) * PAGE_SIZE;

  const pageRows = sorted.slice(
    start,
    start + PAGE_SIZE
  );

  const from =
    sorted.length === 0
      ? 0
      : start + 1;

  const to =
    start + pageRows.length;

  /* ---------------------------------------------------------------- */
  /* Stats                                                             */
  /* ---------------------------------------------------------------- */

  const total = students.length;

  const activeCount =
    students.filter(
      (s) => s.status === "ACTIVE"
    ).length;

  const inactiveCount =
    total - activeCount;

  const unpaidCount =
    students.filter(
      (s) =>
        s.status === "ACTIVE" &&
        thisMonthSummary(s).unpaid > 0
    ).length;

  /* ---------------------------------------------------------------- */
  /* Actions                                                           */
  /* ---------------------------------------------------------------- */

  function clearFilters() {
    setQuery("");
    setCourseFilter("ALL");
    setStatusFilter("ALL");
    setPaymentFilter("ALL");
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

    studentStore.reset();

    clearFilters();

    setSortKey(null);
    setSortDir("asc");

    setTimeout(
      () => setRefreshing(false),
      600
    );
  }

  function createStudent(
    data: StudentFormValues,
    password: string
  ) {
    const student = studentStore.add(
      data,
      data.courses
    );

    setModal({
      kind: "credentials",
      name: student.name,
      regNo: student.regNo,
      password,
    });
  }

  function openStudent(id: number) {
    navigate(`/office/students/${id}`);
  }

  /* ---------------------------------------------------------------- */
  /* Render                                                            */
  /* ---------------------------------------------------------------- */

  return (
    <div className="w-full space-y-5 sm:space-y-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">

        <p className="text-sm text-slate-500">
          Manage student accounts

          {IS_SAMPLE_DATA && (
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              Sample data
            </span>
          )}
        </p>

        <div className="flex w-full gap-2 sm:w-auto">

          <button
            onClick={refresh}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:flex-none"
          >
            <RefreshCw
              size={16}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />
            Refresh
          </button>

          <button
            onClick={() =>
              setModal({ kind: "add" })
            }
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:flex-none"
          >
            <UserPlus size={16} />
            Add student
          </button>

        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">

        <Stat
          label="Total students"
          value={total}
          icon={Users}
          tint="bg-brand-50 text-brand-700"
        />

        <Stat
          label="Active"
          value={activeCount}
          icon={UserCheck}
          tint="bg-green-50 text-green-700"
        />

        <Stat
          label="Inactive"
          value={inactiveCount}
          icon={UserX}
          tint="bg-slate-100 text-slate-600"
        />

        <Stat
          label="Unpaid this month"
          value={unpaidCount}
          icon={Wallet}
          tint="bg-red-50 text-red-700"
        />

      </div>

      {/* FILTER BAR */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 md:grid-cols-3 xl:grid-cols-[1fr_170px_170px_200px]">

        <div className="relative md:col-span-3 xl:col-span-1">

          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={query}
            onChange={(e) =>
              setQuery(e.target.value)
            }
            placeholder="Search by name or registration number"
            aria-label="Search students"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />

        </div>

        <SelectBox
          icon={UserCheck}
          value={statusFilter}
          onChange={setStatusFilter}
          label="Filter by status"
        >
          <option value="ALL">
            All status
          </option>

          <option value="ACTIVE">
            Active
          </option>

          <option value="INACTIVE">
            Inactive
          </option>
        </SelectBox>

        <SelectBox
          icon={Wallet}
          value={paymentFilter}
          onChange={setPaymentFilter}
          label="Filter by payment"
        >
          <option value="ALL">
            All payments
          </option>

          <option value="PAID">
            Paid
          </option>

          <option value="UNPAID">
            Unpaid
          </option>
        </SelectBox>

        <SelectBox
          icon={BookOpen}
          value={courseFilter}
          onChange={setCourseFilter}
          label="Filter by class"
        >
          <option value="ALL">
            All classes
          </option>

          {courseNames.map((c) => (
            <option key={c}>
              {c}
            </option>
          ))}
        </SelectBox>

      </div>

      {/* STUDENTS TABLE */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {sorted.length === 0 ? (

          <div className="py-14 text-center">

            <p className="text-sm text-slate-500">
              No students match your search.
            </p>

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="mt-2 text-sm font-medium text-brand-700 hover:underline"
              >
                Clear filters
              </button>
            )}

          </div>

        ) : (

          <>

            {/* MOBILE */}
            <ul className="divide-y divide-slate-100 md:hidden">

              {pageRows.map((s) => (

                <li
                  key={s.id}
                  onClick={() =>
                    openStudent(s.id)
                  }
                  className="flex cursor-pointer items-center gap-3 px-4 py-4 hover:bg-slate-50/60"
                >

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                    {s.name.charAt(0)}
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="truncate text-sm font-semibold">
                      {s.name}
                    </p>

                    <p className="truncate text-xs font-semibold text-brand-700">
                      {s.regNo}
                    </p>

                    <div className="mt-1.5">
                      <CourseChips
                        names={s.enrollments.map(
                          (e) => e.course
                        )}
                      />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={s.status}
                      />

                      <PaymentLabel
                        info={paymentInfo(s)}
                      />
                    </div>

                  </div>

                  <EyeLink
                    id={s.id}
                    name={s.name}
                  />

                </li>

              ))}

            </ul>

            {/* DESKTOP */}
            <div className="hidden md:block">

              <table className="w-full text-left text-sm">

                <thead>

                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">

                    <th className="px-5 py-3.5">
                      Student ID
                    </th>

                    <th className="px-5 py-3.5">

                      <SortHeader
                        label="Student"
                        active={
                          sortKey === "name"
                        }
                        dir={sortDir}
                        onClick={() =>
                          toggleSort("name")
                        }
                      />

                      <span className="mx-1.5 font-normal text-slate-300">
                        /
                      </span>

                      <SortHeader
                        label="Joined"
                        active={
                          sortKey === "joined"
                        }
                        dir={sortDir}
                        onClick={() =>
                          toggleSort("joined")
                        }
                      />

                    </th>

                    <th className="px-5 py-3.5">
                      Phone
                    </th>

                    <th className="px-5 py-3.5">
                      Classes
                    </th>

                    <th className="px-5 py-3.5">
                      Payment
                    </th>

                    <th className="px-5 py-3.5">
                      Status
                    </th>

                    <th className="px-5 py-3.5 text-right">
                      Action
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {pageRows.map((s) => (

                    <tr
                      key={s.id}
                      onClick={() =>
                        openStudent(s.id)
                      }
                      className="cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-slate-50/60"
                    >

                      <td className="px-5 py-4 font-semibold text-brand-700">
                        {s.regNo}
                      </td>

                      <td className="px-5 py-4">

                        <p className="font-medium">
                          {s.name}
                        </p>

                        <p className="text-xs text-slate-400">
                          Joined{" "}
                          {fmtDate(s.joined)}
                        </p>

                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {s.phone}
                      </td>

                      <td className="px-5 py-4">

                        <CourseChips
                          names={s.enrollments.map(
                            (e) => e.course
                          )}
                        />

                      </td>

                      <td className="px-5 py-4">

                        <PaymentLabel
                          info={paymentInfo(s)}
                        />

                      </td>

                      <td className="px-5 py-4">

                        <StatusBadge
                          status={s.status}
                        />

                      </td>

                      <td className="px-5 py-4">

                        <div className="flex justify-end">

                          <EyeLink
                            id={s.id}
                            name={s.name}
                          />

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </>

        )}

        {/* PAGINATION */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">

          <p>
            Showing {from}&ndash;{to} of{" "}
            {sorted.length}{" "}
            {sorted.length === 1
              ? "student"
              : "students"}

            {sorted.length !== total
              ? ` (${total} in total)`
              : ""}
          </p>

          <div className="flex items-center gap-3">

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="font-medium text-brand-700 hover:underline"
              >
                Clear filters
              </button>
            )}

            {totalPages > 1 && (

              <div className="flex items-center gap-2">

                <button
                  onClick={() =>
                    setPage(safePage - 1)
                  }
                  disabled={safePage === 1}
                  aria-label="Previous page"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                </button>

                <span>
                  Page {safePage} of{" "}
                  {totalPages}
                </span>

                <button
                  onClick={() =>
                    setPage(safePage + 1)
                  }
                  disabled={
                    safePage === totalPages
                  }
                  aria-label="Next page"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={15} />
                </button>

              </div>

            )}

          </div>

        </div>

      </section>

      {/* ADD STUDENT */}
      {modal?.kind === "add" && (

        <Modal
          title="Add student"
          onClose={() => setModal(null)}
        >

          <StudentForm
            regNo={studentStore.nextRegNo()}
            withPassword
            withCourses
            submitLabel="Create student"
            onCancel={() =>
              setModal(null)
            }
            onSave={createStudent}
          />

        </Modal>

      )}

      {/* CREDENTIALS */}
      {modal?.kind === "credentials" && (

        <Modal
          title="Student created"
          onClose={() => setModal(null)}
        >

          <CredentialsBox
            name={modal.name}
            regNo={modal.regNo}
            password={modal.password}
            onDone={() =>
              setModal(null)
            }
          />

        </Modal>

      )}

    </div>
  );
}
