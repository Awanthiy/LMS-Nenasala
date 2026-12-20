import { useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  Eye,
  Users,
  BookOpen,
  CalendarDays,
  GraduationCap,
} from "lucide-react";

type ClassItem = {
  id: string;
  name: string;
  course: string;
  teacher: string;
  schedule: string;
  room: string;
  students: number;
  fee: number;
  status: "Active" | "Upcoming" | "Completed";
};

const sampleClasses: ClassItem[] = [
  {
    id: "CLS-2027-001",
    name: "Science - Grade 10",
    course: "Science",
    teacher: "Mr. Kasun Perera",
    schedule: "Monday · 5:00 PM",
    room: "Class Room 01",
    students: 28,
    fee: 3500,
    status: "Active",
  },
  {
    id: "CLS-2027-002",
    name: "Mathematics - Grade 10",
    course: "Mathematics",
    teacher: "Ms. Nethmi Silva",
    schedule: "Tuesday · 5:00 PM",
    room: "Class Room 02",
    students: 31,
    fee: 3500,
    status: "Active",
  },
  {
    id: "CLS-2027-003",
    name: "English - Grade 11",
    course: "English",
    teacher: "Ms. Dilini Fernando",
    schedule: "Wednesday · 4:30 PM",
    room: "Class Room 03",
    students: 22,
    fee: 3000,
    status: "Active",
  },
  {
    id: "CLS-2027-004",
    name: "Tamil - Grade 10",
    course: "Tamil",
    teacher: "Mr. Sahan Fernando",
    schedule: "Thursday · 5:00 PM",
    room: "Class Room 04",
    students: 19,
    fee: 3000,
    status: "Upcoming",
  },
  {
    id: "CLS-2027-005",
    name: "Science - Grade 11",
    course: "Science",
    teacher: "Mr. Kasun Perera",
    schedule: "Saturday · 9:00 AM",
    room: "Class Room 01",
    students: 25,
    fee: 3500,
    status: "Active",
  },
  {
    id: "CLS-2027-006",
    name: "Mathematics - Grade 11",
    course: "Mathematics",
    teacher: "Ms. Nethmi Silva",
    schedule: "Sunday · 9:00 AM",
    room: "Class Room 02",
    students: 27,
    fee: 3500,
    status: "Completed",
  },
];

function money(value: number) {
  return `LKR ${value.toLocaleString("en-LK")}`;
}

function StatusPill({ status }: { status: ClassItem["status"] }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#eaf8f0] px-3 py-1 text-xs font-medium text-[#16834b]">
        Active
      </span>
    );
  }

  if (status === "Upcoming") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#fff5e8] px-3 py-1 text-xs font-medium text-[#c77716]">
        Upcoming
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-[#f1f3f5] px-3 py-1 text-xs font-medium text-[#667085]">
      Completed
    </span>
  );
}

export default function OfficeClasses() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All status");
  const [course, setCourse] = useState("All classes");
  const [refreshing, setRefreshing] = useState(false);

  const filteredClasses = useMemo(() => {
    const q = query.trim().toLowerCase();

    return sampleClasses.filter((item) => {
      const matchesQuery =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.course.toLowerCase().includes(q) ||
        item.teacher.toLowerCase().includes(q);

      const matchesStatus =
        status === "All status" || item.status === status;

      const matchesCourse =
        course === "All classes" || item.course === course;

      return matchesQuery && matchesStatus && matchesCourse;
    });
  }, [query, status, course]);

  const totalClasses = sampleClasses.length;

  const activeClasses = sampleClasses.filter(
    (item) => item.status === "Active"
  ).length;

  const totalStudents = sampleClasses.reduce(
    (sum, item) => sum + item.students,
    0
  );

  const upcomingClasses = sampleClasses.filter(
    (item) => item.status === "Upcoming"
  ).length;

  function refresh() {
    setRefreshing(true);

    window.setTimeout(() => {
      setRefreshing(false);
    }, 500);
  }

  return (
    <div className="min-h-full bg-[#f8fafb]">
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#182230]">
            Classes
          </h1>

          <div className="mt-1 flex items-center gap-2">
            <p className="text-sm text-[#667085]">
              Manage classes, schedules and student enrollments
            </p>

            <span className="rounded-full bg-[#fff6eb] px-2.5 py-1 text-[11px] font-medium text-[#c76d0b]">
              Sample data
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#dfe3e8] bg-white px-4 text-sm font-medium text-[#344054] shadow-sm transition hover:bg-[#fafafa]"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            Refresh
          </button>

          <button
            type="button"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#f58212] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#df7008]"
          >
            <Plus className="h-4 w-4" />
            Add class
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wide text-[#667085]">
                Total classes
              </p>

              <p className="mt-2 text-[30px] font-semibold leading-none text-[#101828]">
                {totalClasses}
              </p>
            </div>

            <div className="rounded-xl bg-[#fff7ed] p-3">
              <BookOpen className="h-5 w-5 text-[#e9790b]" />
            </div>
          </div>
        </div>

        {/* Active */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wide text-[#667085]">
                Active
              </p>

              <p className="mt-2 text-[30px] font-semibold leading-none text-[#101828]">
                {activeClasses}
              </p>
            </div>

            <div className="rounded-xl bg-[#ecfdf3] p-3">
              <CalendarDays className="h-5 w-5 text-[#12b76a]" />
            </div>
          </div>
        </div>

        {/* Students */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wide text-[#667085]">
                Enrolled students
              </p>

              <p className="mt-2 text-[30px] font-semibold leading-none text-[#101828]">
                {totalStudents}
              </p>
            </div>

            <div className="rounded-xl bg-[#f2f4f7] p-3">
              <Users className="h-5 w-5 text-[#667085]" />
            </div>
          </div>
        </div>

        {/* Upcoming */}
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[13px] font-medium uppercase tracking-wide text-[#667085]">
                Upcoming
              </p>

              <p className="mt-2 text-[30px] font-semibold leading-none text-[#101828]">
                {upcomingClasses}
              </p>
            </div>

            <div className="rounded-xl bg-[#fff7ed] p-3">
              <GraduationCap className="h-5 w-5 text-[#e9790b]" />
            </div>
          </div>
        </div>
      </div>

      {/* Search + filters */}
      <div className="mb-6 rounded-2xl border border-[#e5e7eb] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#98a2b3]" />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by class name, teacher or class ID"
              className="h-11 w-full rounded-xl border border-[#dfe3e8] bg-white pl-11 pr-4 text-sm text-[#344054] outline-none placeholder:text-[#98a2b3] focus:border-[#f58212] focus:ring-2 focus:ring-[#f58212]/10"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-11 rounded-xl border border-[#dfe3e8] bg-white px-4 text-sm text-[#344054] outline-none focus:border-[#f58212]"
          >
            <option>All status</option>
            <option>Active</option>
            <option>Upcoming</option>
            <option>Completed</option>
          </select>

          <select
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="h-11 rounded-xl border border-[#dfe3e8] bg-white px-4 text-sm text-[#344054] outline-none focus:border-[#f58212]"
          >
            <option>All classes</option>
            <option>Science</option>
            <option>Mathematics</option>
            <option>English</option>
            <option>Tamil</option>
          </select>
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)] md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead>
              <tr className="border-b border-[#eaecf0] bg-[#fcfcfd]">
                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  CLASS ID
                </th>

                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  CLASS
                </th>

                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  TEACHER
                </th>

                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  SCHEDULE
                </th>

                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  STUDENTS
                </th>

                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  FEE
                </th>

                <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  STATUS
                </th>

                <th className="px-5 py-4 text-right text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  ACTION
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#f0f2f4]">
              {filteredClasses.map((item) => (
                <tr
                  key={item.id}
                  className="transition hover:bg-[#fffaf5]"
                >
                  <td className="px-5 py-5">
                    <span className="font-medium text-[#c76d0b]">
                      {item.id}
                    </span>
                  </td>

                  <td className="px-5 py-5">
                    <div>
                      <p className="font-semibold text-[#101828]">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs text-[#98a2b3]">
                        {item.room}
                      </p>
                    </div>
                  </td>

                  <td className="px-5 py-5 text-sm text-[#344054]">
                    {item.teacher}
                  </td>

                  <td className="px-5 py-5">
                    <div>
                      <p className="text-sm text-[#344054]">
                        {item.schedule}
                      </p>
                    </div>
                  </td>

                  <td className="px-5 py-5">
                    <div className="flex items-center gap-2 text-sm text-[#344054]">
                      <Users className="h-4 w-4 text-[#98a2b3]" />
                      {item.students}
                    </div>
                  </td>

                  <td className="px-5 py-5 text-sm font-medium text-[#344054]">
                    {money(item.fee)}
                  </td>

                  <td className="px-5 py-5">
                    <StatusPill status={item.status} />
                  </td>

                  <td className="px-5 py-5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        alert(
                          `${item.name}\n\nClass ID: ${item.id}\nTeacher: ${item.teacher}\nSchedule: ${item.schedule}\nStudents: ${item.students}\nFee: ${money(item.fee)}`
                        )
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfe3e8] bg-white text-[#667085] transition hover:border-[#f58212] hover:text-[#f58212]"
                      title="View class"
                    >
                      <Eye className="h-[17px] w-[17px]" />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredClasses.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-16 text-center text-sm text-[#667085]"
                  >
                    No classes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table footer */}
        <div className="flex items-center justify-between border-t border-[#eaecf0] px-5 py-4">
          <p className="text-sm text-[#667085]">
            Showing{" "}
            <span className="font-medium text-[#344054]">
              {filteredClasses.length}
            </span>{" "}
            of{" "}
            <span className="font-medium text-[#344054]">
              {sampleClasses.length}
            </span>{" "}
            classes
          </p>
        </div>
      </div>

      {/* Mobile */}
      <div className="space-y-3 md:hidden">
        {filteredClasses.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#e5e7eb] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.06)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#c76d0b]">
                  {item.id}
                </p>

                <h3 className="mt-1 font-semibold text-[#101828]">
                  {item.name}
                </h3>

                <p className="mt-1 text-sm text-[#667085]">
                  {item.course}
                </p>
              </div>

              <StatusPill status={item.status} />
            </div>

            <div className="mt-4 space-y-2 border-t border-[#f0f2f4] pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[#98a2b3]">Teacher</span>
                <span className="text-right font-medium text-[#344054]">
                  {item.teacher}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-[#98a2b3]">Schedule</span>
                <span className="text-right text-[#344054]">
                  {item.schedule}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-[#98a2b3]">Students</span>
                <span className="font-medium text-[#344054]">
                  {item.students}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-[#98a2b3]">Monthly fee</span>
                <span className="font-medium text-[#344054]">
                  {money(item.fee)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                alert(
                  `${item.name}\n\nClass ID: ${item.id}\nTeacher: ${item.teacher}\nSchedule: ${item.schedule}\nStudents: ${item.students}\nFee: ${money(item.fee)}`
                )
              }
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#dfe3e8] text-sm font-medium text-[#344054] hover:bg-[#fafafa]"
            >
              <Eye className="h-4 w-4" />
              View class
            </button>
          </div>
        ))}

        {filteredClasses.length === 0 && (
          <div className="rounded-2xl border border-[#e5e7eb] bg-white p-10 text-center text-sm text-[#667085]">
            No classes found.
          </div>
        )}
      </div>
    </div>
  );
}
