import { createStudent as saveStudent } from "../../api/student.api";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import AdvancedStudentForm from "../../components/AdvancedStudentForm";
import { CredentialsBox, type StudentFormValues } from "../../components/StudentParts";
import { studentStore } from "../../data/studentStore";

type Created = { id: number; name: string; regNo: string; password: string; photo?: string };

export default function OfficeAddStudent() {
  const navigate = useNavigate();
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState("");
  const saving = useRef(false);

  async function createStudent(data: StudentFormValues, password: string) {
    if (saving.current) return;
    saving.current = true;
    setError("");
    try {
      const student = await saveStudent(data, data.courses, password);
      studentStore.insert(student);
      setCreated({ id: student.id, name: student.name, regNo: student.regNo, password, photo: student.photo });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the student.");
    } finally {
      saving.current = false;
    }
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="w-full space-y-6">
      <header>
        <Link
          to="/office/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to students
        </Link>
        <h1 className="sr-only">
          {created ? "Student created" : "Add student"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {created
            ? `${created.name} can now sign in with the details below.`
            : "Enter the student's details, choose their classes and set a password."}
        </p>
      </header>

      {created ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            {created.photo ? (
              <img src={created.photo} alt="" className="h-11 w-11 rounded-full object-cover ring-1 ring-slate-200" />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={22} />
              </div>
            )}
            <p className="text-sm font-semibold text-slate-900">Account ready</p>
          </div>

          <div className="max-w-xl">
            <CredentialsBox
              name={created.name}
              regNo={created.regNo}
              password={created.password}
              onDone={() => navigate("/office/students")}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4 text-sm font-medium">
            <Link to={`/office/students/${created.id}`} className="text-brand-700 hover:underline">
              View student profile
            </Link>
            <button onClick={() => setCreated(null)} className="text-brand-700 hover:underline">
              Add another student
            </button>
          </div>
        </section>
      ) : (
        <>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <AdvancedStudentForm
          suggestedRegNo={studentStore.nextRegNo()}
          submitLabel="Create student"
          onCancel={() => navigate("/office/students")}
          onSave={createStudent}
        />
        </>
      )}
    </div>
  );
}
