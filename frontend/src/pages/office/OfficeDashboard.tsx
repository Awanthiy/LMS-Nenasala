import { useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  WalletCards,
  BookOpen,
  Search,
  RefreshCw,
  Eye,
  ArrowRight,
  UserPlus,
  CreditCard,
  CalendarDays,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { CURRENT_MONTH, studentStore, useStudents } from "../../data/studentStore";

export default function OfficeDashboard() {
  const navigate = useNavigate();
  const students = useStudents();

  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const totalStudents = students.length;

  const activeStudents = students.filter(
    (student) => student.active !== false
  ).length;

  const inactiveStudents = students.filter(
    (student) => student.active === false
  ).length;

  const unpaidStudents = students.filter((student) => {
    const enrollments = student.enrollments ?? [];

    return enrollments.some((enrollment) => {
      const payment = student.payments?.find(
        (item) =>
          item.enrollmentId === enrollment.id &&
          item.month === CURRENT_MONTH
      );

      return !payment || payment.status !== "paid";
    });
  }).length;

  const courseCount = useMemo(() => {
    const courses = new Set<string>();

    students.forEach((student) => {
      (student.enrollments ?? []).forEach((enrollment) => {
        if (enrollment.course) {
          courses.add(enrollment.course);
        }
      });
    });

    return courses.size;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const value = query.trim().toLowerCase();

    return students
      .filter((student) => {
        if (!value) return true;

        return (
          student.name.toLowerCase().includes(value) ||
          student.regNo.toLowerCase().includes(value)
        );
      })
      .slice(0, 7);
  }, [students, query]);

  const getPaymentStatus = (student: (typeof students)[number]) => {
    const enrollments = student.enrollments ?? [];

    if (!enrollments.length) {
      return "Unpaid";
    }

    const paid = enrollments.every((enrollment) => {
      const payment = student.payments?.find(
        (item) =>
          item.enrollmentId === enrollment.id &&
          item.month === CURRENT_MONTH
      );

      return payment?.status === "paid";
    });

    return paid ? "Paid" : "Unpaid";
  };

  const refresh = () => {
    setRefreshing(true);
    studentStore.reset();

    window.setTimeout(() => {
      setRefreshing(false);
    }, 500);
  };

  return (
    <div className="min-h-full bg-[#f8fafb]">

      {/* PAGE HEADER */}
      <div className="mb-7 flex items-center justify-between">
        <div>
          <h1 className="text-[23px] font-semibold tracking-[-0.02em] text-[#182230]">
            Dashboard
          </h1>

          <div className="mt-1 flex items-center gap-2">
            <p className="text-[14px] text-[#667085]">
              Overview of office operations
            </p>

            <span className="rounded-full bg-[#fff6eb] px-2.5 py-1 text-[11px] font-medium text-[#c76d0b]">
              Office
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="inline-flex h-[42px] items-center gap-2 rounded-xl border border-[#dfe3e8] bg-white px-4 text-[14px] font-medium text-[#344054] shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition hover:bg-[#fafafa]"
        >
          <RefreshCw
            className={`h-[17px] w-[17px] ${
              refreshing ? "animate-spin" : ""
            }`}
          />
          Refresh
        </button>
      </div>

      {/* STAT CARDS */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {/* TOTAL */}
        <div className="rounded-[17px] border border-[#e5e7eb] bg-white px-5 py-[19px] shadow-[0_1px_3px_rgba(16,24,40,0.07)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.03em] text-[#667085]">
                Total students
              </p>

              <p className="mt-2 text-[31px] font-semibold leading-none tracking-[-0.02em] text-[#101828]">
                {totalStudents}
              </p>
            </div>

            <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[13px] bg-[#fff7ed]">
              <Users className="h-[22px] w-[22px] text-[#e8780b]" />
            </div>
          </div>
        </div>

        {/* ACTIVE */}
        <div className="rounded-[17px] border border-[#e5e7eb] bg-white px-5 py-[19px] shadow-[0_1px_3px_rgba(16,24,40,0.07)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.03em] text-[#667085]">
                Active
              </p>

              <p className="mt-2 text-[31px] font-semibold leading-none tracking-[-0.02em] text-[#101828]">
                {activeStudents}
              </p>
            </div>

            <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[13px] bg-[#ecfdf3]">
              <UserCheck className="h-[22px] w-[22px] text-[#12a861]" />
            </div>
          </div>
        </div>

        {/* UNPAID */}
        <div className="rounded-[17px] border border-[#e5e7eb] bg-white px-5 py-[19px] shadow-[0_1px_3px_rgba(16,24,40,0.07)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.03em] text-[#667085]">
                Unpaid this month
              </p>

              <p className="mt-2 text-[31px] font-semibold leading-none tracking-[-0.02em] text-[#101828]">
                {unpaidStudents}
              </p>
            </div>

            <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[13px] bg-[#fff1f0]">
              <WalletCards className="h-[22px] w-[22px] text-[#d92d20]" />
            </div>
          </div>
        </div>

        {/* CLASSES */}
        <div className="rounded-[17px] border border-[#e5e7eb] bg-white px-5 py-[19px] shadow-[0_1px_3px_rgba(16,24,40,0.07)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.03em] text-[#667085]">
                Active classes
              </p>

              <p className="mt-2 text-[31px] font-semibold leading-none tracking-[-0.02em] text-[#101828]">
                {courseCount}
              </p>
            </div>

            <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[13px] bg-[#f2f4f7]">
              <BookOpen className="h-[22px] w-[22px] text-[#667085]" />
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="mb-7 grid grid-cols-1 gap-4 lg:grid-cols-3">

        <button
          type="button"
          onClick={() => navigate("/office/students")}
          className="group flex items-center justify-between rounded-[16px] border border-[#e5e7eb] bg-white px-5 py-[17px] text-left shadow-[0_1px_3px_rgba(16,24,40,0.05)] transition hover:border-[#f6c38d] hover:shadow-[0_3px_10px_rgba(16,24,40,0.08)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-[#fff7ed]">
              <UserPlus className="h-[19px] w-[19px] text-[#e8780b]" />
            </div>

            <div>
              <p className="text-[14px] font-semibold text-[#182230]">
                Manage students
              </p>

              <p className="mt-0.5 text-[12px] text-[#667085]">
                View student accounts
              </p>
            </div>
          </div>

          <ArrowRight className="h-[17px] w-[17px] text-[#98a2b3] transition group-hover:translate-x-1 group-hover:text-[#f58212]" />
        </button>

        <button
          type="button"
          onClick={() => navigate("/office/payments")}
          className="group flex items-center justify-between rounded-[16px] border border-[#e5e7eb] bg-white px-5 py-[17px] text-left shadow-[0_1px_3px_rgba(16,24,40,0.05)] transition hover:border-[#f6c38d] hover:shadow-[0_3px_10px_rgba(16,24,40,0.08)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-[#fff7ed]">
              <CreditCard className="h-[19px] w-[19px] text-[#e8780b]" />
            </div>

            <div>
              <p className="text-[14px] font-semibold text-[#182230]">
                Manage payments
              </p>

              <p className="mt-0.5 text-[12px] text-[#667085]">
                Record and check payments
              </p>
            </div>
          </div>

          <ArrowRight className="h-[17px] w-[17px] text-[#98a2b3] transition group-hover:translate-x-1 group-hover:text-[#f58212]" />
        </button>

        <button
          type="button"
          onClick={() => navigate("/office/classes")}
          className="group flex items-center justify-between rounded-[16px] border border-[#e5e7eb] bg-white px-5 py-[17px] text-left shadow-[0_1px_3px_rgba(16,24,40,0.05)] transition hover:border-[#f6c38d] hover:shadow-[0_3px_10px_rgba(16,24,40,0.08)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-[#f2f4f7]">
              <CalendarDays className="h-[19px] w-[19px] text-[#667085]" />
            </div>

            <div>
              <p className="text-[14px] font-semibold text-[#182230]">
                View classes
              </p>

              <p className="mt-0.5 text-[12px] text-[#667085]">
                Classes and schedules
              </p>
            </div>
          </div>

          <ArrowRight className="h-[17px] w-[17px] text-[#98a2b3] transition group-hover:translate-x-1 group-hover:text-[#f58212]" />
        </button>
      </div>

      {/* RECENT STUDENTS */}
      <div className="overflow-hidden rounded-[17px] border border-[#e5e7eb] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">

        <div className="flex flex-col gap-3 border-b border-[#eaecf0] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#182230]">
              Recent students
            </h2>

            <p className="mt-1 text-[12px] text-[#667085]">
              Latest student accounts
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/office/students")}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#d96f09] hover:text-[#b85d05]"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* SEARCH */}
        <div className="border-b border-[#eaecf0] px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#98a2b3]" />

            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search students..."
              className="h-[42px] w-full rounded-xl border border-[#dfe3e8] bg-white pl-10 pr-4 text-[13px] text-[#344054] outline-none placeholder:text-[#98a2b3] focus:border-[#f58212] focus:ring-2 focus:ring-[#f58212]/10"
            />
          </div>
        </div>

        {/* TABLE */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[950px]">

            <thead>
              <tr className="border-b border-[#eaecf0] bg-[#fcfcfd]">

                <th className="px-5 py-[13px] text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  STUDENT ID
                </th>

                <th className="px-5 py-[13px] text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  STUDENT
                </th>

                <th className="px-5 py-[13px] text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  PHONE
                </th>

                <th className="px-5 py-[13px] text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  CLASSES
                </th>

                <th className="px-5 py-[13px] text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  PAYMENT
                </th>

                <th className="px-5 py-[13px] text-left text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  STATUS
                </th>

                <th className="px-5 py-[13px] text-right text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  ACTION
                </th>

              </tr>
            </thead>

            <tbody className="divide-y divide-[#f0f2f4]">

              {filteredStudents.map((student) => {
                const paymentStatus = getPaymentStatus(student);
                const enrollments = student.enrollments ?? [];

                return (
                  <tr
                    key={student.id}
                    className="transition hover:bg-[#fffaf5]"
                  >

                    <td className="px-5 py-[15px]">
                      <span className="text-[13px] font-medium text-[#c76d0b]">
                        {student.regNo}
                      </span>
                    </td>

                    <td className="px-5 py-[15px]">
                      <p className="text-[13px] font-semibold text-[#101828]">
                        {student.name}
                      </p>

                      <p className="mt-0.5 text-[11px] text-[#98a2b3]">
                        Student account
                      </p>
                    </td>

                    <td className="px-5 py-[15px] text-[13px] text-[#344054]">
                      {student.phone || "-"}
                    </td>

                    <td className="px-5 py-[15px]">
                      <div className="flex max-w-[260px] flex-wrap gap-1.5">

                        {enrollments.slice(0, 2).map((enrollment) => (
                          <span
                            key={enrollment.id}
                            className="rounded-full bg-[#f3f5f7] px-2.5 py-1 text-[11px] font-medium text-[#475467]"
                          >
                            {enrollment.course}
                          </span>
                        ))}

                        {enrollments.length > 2 && (
                          <span className="rounded-full bg-[#fff6eb] px-2.5 py-1 text-[11px] font-medium text-[#c76d0b]">
                            +{enrollments.length - 2}
                          </span>
                        )}

                        {!enrollments.length && (
                          <span className="text-[12px] text-[#98a2b3]">
                            -
                          </span>
                        )}

                      </div>
                    </td>

                    <td className="px-5 py-[15px]">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          paymentStatus === "Paid"
                            ? "bg-[#eaf8f0] text-[#16834b]"
                            : "bg-[#fff0f0] text-[#c92a2a]"
                        }`}
                      >
                        {paymentStatus}
                      </span>
                    </td>

                    <td className="px-5 py-[15px]">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          student.active !== false
                            ? "bg-[#eaf8f0] text-[#16834b]"
                            : "bg-[#f1f3f5] text-[#667085]"
                        }`}
                      >
                        {student.active !== false
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-[15px] text-right">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/office/students/${student.id}`)
                        }
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#dfe3e8] bg-white text-[#667085] transition hover:border-[#f58212] hover:text-[#f58212]"
                        title="View student"
                      >
                        <Eye className="h-[16px] w-[16px]" />
                      </button>
                    </td>

                  </tr>
                );
              })}

              {!filteredStudents.length && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-14 text-center text-[13px] text-[#667085]"
                  >
                    No students found.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>

        {/* MOBILE */}
        <div className="space-y-3 p-4 md:hidden">

          {filteredStudents.map((student) => {
            const paymentStatus = getPaymentStatus(student);

            return (
              <div
                key={student.id}
                className="rounded-xl border border-[#e5e7eb] bg-white p-4"
              >

                <div className="flex items-start justify-between gap-3">

                  <div>
                    <p className="text-[11px] font-medium text-[#c76d0b]">
                      {student.regNo}
                    </p>

                    <h3 className="mt-1 text-[14px] font-semibold text-[#101828]">
                      {student.name}
                    </h3>

                    <p className="mt-1 text-[12px] text-[#667085]">
                      {student.phone || "-"}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] ${
                      student.active !== false
                        ? "bg-[#eaf8f0] text-[#16834b]"
                        : "bg-[#f1f3f5] text-[#667085]"
                    }`}
                  >
                    {student.active !== false
                      ? "Active"
                      : "Inactive"}
                  </span>

                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#f0f2f4] pt-3">

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] ${
                      paymentStatus === "Paid"
                        ? "bg-[#eaf8f0] text-[#16834b]"
                        : "bg-[#fff0f0] text-[#c92a2a]"
                    }`}
                  >
                    {paymentStatus}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/office/students/${student.id}`)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe3e8] px-3 py-2 text-[12px] font-medium text-[#344054]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </button>

                </div>

              </div>
            );
          })}

        </div>

      </div>

      {/* SMALL FOOTER INFO */}
      <div className="mt-4 flex items-center justify-between px-1 text-[11px] text-[#98a2b3]">
        <span>
          Nenasala Office Management
        </span>

        <span>
          {inactiveStudents} inactive student
          {inactiveStudents === 1 ? "" : "s"}
        </span>
      </div>

    </div>
  );
}
