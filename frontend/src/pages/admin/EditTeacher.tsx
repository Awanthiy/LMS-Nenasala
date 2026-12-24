import { setMockPassword } from "../../api/auth.api";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import AdvancedTeacherForm, { type TeacherDraft } from "../../components/AdvancedTeacherForm";
import { TeacherCredentials } from "../../components/TeacherParts";
import { teacherStore, useTeachers } from "../../data/teacherStore";

type Update = Parameters<typeof teacherStore.update>[1];

export default function AdminEditTeacher() {
  const { id } = useParams();
  const navigate = useNavigate();
  const teachers = useTeachers();
  const teacher = teachers.find((t) => t.id === Number(id));
  const [done, setDone] = useState<{ password: string } | null>(null);

  if (!teacher) {
    return (
      <div className="w-full space-y-4">
        <Link to="/admin/teachers" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft size={16} /> Back to teachers
        </Link>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-semibold">Teacher not found</p>
          <p className="mt-1 text-sm text-slate-500">This is sample data, so teachers added earlier disappear when the page is refreshed.</p>
        </div>
      </div>
    );
  }

  const current = teacher;
  const detail = `/admin/teachers/${current.id}`;

  function save(data: TeacherDraft, password: string) {
    teacherStore.update(current.id, { name: data.name, phone: data.phone, photo: data.photo } as unknown as Update);

    teacherStore.setGrades(current.id, data.grades);
    data.classes.filter((c) => !current.classes.includes(c)).forEach((c) => teacherStore.assign(current.id, c));
    current.classes.filter((c) => !data.classes.includes(c)).forEach((c) => teacherStore.unassign(current.id, c));

    if (password) {
      setMockPassword("teacher", current.id, password);
      setDone({ password });
      window.scrollTo({ top: 0 });
    } else {
      navigate(detail);
    }
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <Link to={detail} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft size={16} /> Back to {current.name}
        </Link>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {done ? "Password updated" : "Edit teacher"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {done
            ? `The changes for ${current.name} are saved. Give the new password to the teacher.`
            : "Change the details, classes or password. Nothing changes until you press Save changes."}
        </p>
      </header>

      {done ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={22} />
            </div>
            <p className="text-sm font-semibold text-slate-900">Changes saved</p>
          </div>
          <div className="max-w-xl">
            <TeacherCredentials name={current.name} regNo={current.regNo} password={done.password} onDone={() => navigate(detail)} />
          </div>
        </section>
      ) : (
        <AdvancedTeacherForm
          key={current.id}
          mode="edit"
          initial={{
            regNo: current.regNo,
            name: current.name,
            phone: current.phone,
            classes: current.classes,
            grades: current.grades,
            photo: (current as { photo?: string }).photo,
          }}
          suggestedRegNo={current.regNo}
          existingRegNos={[]}
          submitLabel="Save changes"
          onCancel={() => navigate(detail)}
          onSave={save}
        />
      )}
    </div>
  );
}
