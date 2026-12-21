import { createTeacher as saveTeacher } from "../../api/teacher.api";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import AdvancedTeacherForm, { type TeacherDraft } from "../../components/AdvancedTeacherForm";
import { TeacherCredentials, type TeacherFormValues } from "../../components/TeacherParts";
import { teacherStore, useTeachers } from "../../data/teacherStore";

type Created = { id: number; name: string; regNo: string; password: string; photo?: string };

export default function AdminAddTeacher() {
  const navigate = useNavigate();
  const teachers = useTeachers();
  const [created, setCreated] = useState<Created | null>(null);

  async function createTeacher(data: TeacherDraft, password: string) {
    const teacher = await saveTeacher(data as unknown as TeacherFormValues, data.classes, password).catch((e: Error) => {
      window.alert(e.message);
      return null;
    });
    if (!teacher) return;
    // The server saves the password when the teacher is created.
    setCreated({ id: teacher.id, name: teacher.name, regNo: teacher.regNo, password, photo: data.photo });
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <Link
          to="/admin/teachers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to teachers
        </Link>
        <h1 className="sr-only">
          {created ? "Teacher created" : "Add teacher"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {created
            ? `${created.name} can now sign in with the details below.`
            : "Enter the teacher's details, choose their classes and set a password."}
        </p>
      </header>

      {created ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              {created.photo ? <img src={created.photo} alt="" className="h-11 w-11 rounded-full object-cover" /> : <CheckCircle2 size={22} />}
            </div>
            <p className="text-sm font-semibold text-slate-900">Account ready</p>
          </div>

          <div className="max-w-xl">
            <TeacherCredentials
              name={created.name}
              regNo={created.regNo}
              password={created.password}
              onDone={() => navigate("/admin/teachers")}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4 text-sm font-medium">
            <Link to={`/admin/teachers/${created.id}`} className="text-brand-700 hover:underline">
              View teacher profile
            </Link>
            <button onClick={() => setCreated(null)} className="text-brand-700 hover:underline">
              Add another teacher
            </button>
          </div>
        </section>
      ) : (
        <AdvancedTeacherForm
          suggestedRegNo={teacherStore.nextRegNo()}
          existingRegNos={teachers.map((t) => t.regNo)}
          submitLabel="Create teacher"
          onCancel={() => navigate("/admin/teachers")}
          onSave={createTeacher}
        />
      )}
    </div>
  );
}
