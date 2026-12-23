import { thisMonthSummary, outstandingItems, type Student } from "./studentStore";

// Numbers for the dashboards. Only active students who have at least one class are counted for payments.
export function paymentSnapshot(students: Student[]) {
  const active = students.filter((s) => s.status === "ACTIVE");
  const withClasses = active.filter((s) => s.enrollments.length > 0);
  const unpaid = withClasses.filter((s) => thisMonthSummary(s).unpaid > 0);
  return {
    total: students.length,
    active: active.length,
    counted: withClasses.length,
    unpaid,
    paid: withClasses.length - unpaid.length,
    outstanding: unpaid.reduce((sum, s) => sum + outstandingItems(s).reduce((n, p) => n + p.amount, 0), 0),
  };
}

export function percent(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ${hrs === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}
