import { useMemo, useState } from "react";
import { Search, UserPlus, RefreshCw, Users, UserCheck, UserX, BookOpen } from "lucide-react";
import { Modal } from "../../components/Modal";
import { StatusBadge } from "../../components/StudentParts";
import { TeacherForm, TeacherCredentials, type TeacherFormValues } from "../../components/TeacherParts";
import { Stat, SelectBox, EyeLink, ClassChips } from "../../components/ListParts";
import { courseNames, fmtDate } from "../../data/studentStore";
import { teacherStore, uncoveredClasses, useTeachers } from "../../data/teacherStore";

type ModalState =
  | null
  | { kind: "add" }
  | { kind: "credentials"; name: string; regNo: string; password: string };

export default function AdminTeachers() {
  const teachers = useTeachers();
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modal, setModal] = useState<ModalState>(null);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchesQuery = !q || t.name.toLowerCase().includes(q) || t.regNo.toLowerCase().includes(q);
      const matchesClass = classFilter === "ALL" || t.classes.includes(classFilter);
      const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
      return matchesQuery && matchesClass && matchesStatus;
    });
  }, [teachers, query, classFilter, statusFilter]);

  const total = teachers.length;
  const activeCount = teachers.filter((t) => t.status === "ACTIVE").length;
  const inactiveCount = total - activeCount;
  const uncovered = uncoveredClasses(teachers).length;

  function refresh() {
    setRefreshing(true);
    teacherStore.reset();
    setQuery("");
    setClassFilter("ALL");
    setStatusFilter("ALL");
    setTimeout(() => setRefreshing(false), 600);
  }

  function createTeacher(data: TeacherFormValues, password: string) {
    const teacher = teacherStore.add(data, data.classes);
    setModal({ kind: "credentials", name: teacher.name, regNo: teacher.regNo, password });
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Manage teacher accounts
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
            Add teacher
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Total teachers" value={total} icon={Users} tint="bg-brand-50 text-brand-700" />
        <Stat label="Active" value={activeCount} icon={UserCheck} tint="bg-green-50 text-green-700" />
        <Stat label="Inactive" value={inactiveCount} icon={UserX} tint="bg-slate-100 text-slate-600" />
        <Stat
          label="Classes without teacher"
          value={uncovered}
          icon={BookOpen}
          tint={uncovered > 0 ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}
        />
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 md:grid-cols-[1fr_190px_230px]">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or teacher ID"
            aria-label="Search teachers"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <SelectBox icon={UserCheck} value={statusFilter} onChange={setStatusFilter} label="Filter by status">
          <option value="ALL">All status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </SelectBox>
        <SelectBox icon={BookOpen} value={classFilter} onChange={setClassFilter} label="Filter by class">
          <option value="ALL">All classes</option>
          {courseNames.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectBox>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="py-14 text-center text-sm text-slate-500">No teachers match your search.</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-4 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                    {t.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.name}</p>
                    <p className="truncate text-xs font-semibold text-brand-700">{t.regNo}</p>
                    <div className="mt-1.5">
                      <ClassChips names={t.classes} />
                    </div>
                    <div className="mt-1.5">
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                  <EyeLink to={`/admin/teachers/${t.id}`} label={`View ${t.name}`} />
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Teacher ID</th>
                    <th className="px-5 py-3.5">Teacher</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5">Classes</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                      <td className="px-5 py-4 font-semibold text-brand-700">{t.regNo}</td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{t.name}</p>
                        <p className="text-xs text-slate-400">Joined {fmtDate(t.joined)}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{t.phone}</td>
                      <td className="px-5 py-4">
                        <ClassChips names={t.classes} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <EyeLink to={`/admin/teachers/${t.id}`} label={`View ${t.name}`} />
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
          Showing {filtered.length} of {total} teachers
        </p>
      </section>

      {modal?.kind === "add" && (
        <Modal title="Add teacher" onClose={() => setModal(null)}>
          <TeacherForm
            regNo={teacherStore.nextRegNo()}
            withPassword
            withClasses
            submitLabel="Create teacher"
            onCancel={() => setModal(null)}
            onSave={createTeacher}
          />
        </Modal>
      )}

      {modal?.kind === "credentials" && (
        <Modal title="Teacher created" onClose={() => setModal(null)}>
          <TeacherCredentials
            name={modal.name}
            regNo={modal.regNo}
            password={modal.password}
            onDone={() => setModal(null)}
          />
        </Modal>
      )}
    </div>
  );
}
