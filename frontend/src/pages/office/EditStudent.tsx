import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import AdvancedStudentEditForm, { type StudentEditDraft } from "../../components/AdvancedStudentEditForm";
import { CredentialsBox } from "../../components/StudentParts";
import { GRADES, studentStore, useStudents } from "../../data/studentStore";
import { activityStore } from "../../data/activityStore";

type Update = Parameters<typeof studentStore.update>[1];

export default function OfficeEditStudent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const students = useStudents();
  const student = students.find((s) => s.id === Number(id));
  const [done, setDone] = useState<{ password: string } | null>(null);

  if (!student) {
    return (
      <div className="w-full space-y-4">
        <Link to="/office/students" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft size={16} /> Back to students
        </Link>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="font-semibold">Student not found</p>
          <p className="mt-1 text-sm text-slate-500">This is sample data, so students added earlier disappear when the page is refreshed.</p>
        </div>
      </div>
    );
  }

  const current = student;
  const detail = `/office/students/${current.id}`;

  function save(data: StudentEditDraft, password: string) {
    studentStore.update(current.id, data as unknown as Update);
    if (password) {
      studentStore.setPassword(current.id, password);
      activityStore.add("PASSWORD", `Password reset for student ${current.name} (${current.regNo})`, detail);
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
        <h1 className="sr-only">
          {done ? "Password updated" : "Edit student"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {done
            ? `The changes for ${current.name} are saved. Give the new password to the student.`
            : "Change the details, guardian or password. Nothing changes until you press Save changes."}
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
            <CredentialsBox name={current.name} regNo={current.regNo} password={done.password} onDone={() => navigate(detail)} />
          </div>
        </section>
      ) : (
        <AdvancedStudentEditForm
          key={current.id}
          regNo={current.regNo}
          initial={{
            name: current.name,
            phone: current.phone,
            grade: Number(current.grade) || GRADES[0],
            guardianName: current.guardianName,
            guardianPhone: current.guardianPhone,
            photo: (current as { photo?: string }).photo,
          }}
          classes={current.enrollments.map((e) => e.course)}
          submitLabel="Save changes"
          onCancel={() => navigate(detail)}
          onSave={save}
        />
      )}
    </div>
  );
}

