import { useState, type FormEvent } from "react";
import { inputClass } from "./StudentParts";
import { courseStore, type CourseInput, type CourseRecord } from "../data/courseStore";

export function CourseBadge({ archived }: { archived: boolean }) {
  return archived ? (
    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Archived</span>
  ) : (
    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">Active</span>
  );
}

export function CourseForm({
  initial,
  onCancel,
  onSave,
}: {
  initial?: CourseRecord;
  onCancel: () => void;
  onSave: (name: string, input: CourseInput) => void;
}) {
  const editing = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [fee, setFee] = useState(initial ? String(initial.fee) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    const value = Number(fee);

    if (!editing) {
      if (trimmed.length < 2) return setError("Please enter the course name.");
      if (courseStore.exists(trimmed)) return setError("A course with this name already exists.");
    }
    if (!Number.isFinite(value) || value <= 0 || value > 100000) {
      return setError("Enter the monthly fee, like 3000.");
    }

    onSave(trimmed, { fee: value, description: description.trim() });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="c-name" className="mb-1.5 block text-sm font-medium">
          Course name
        </label>
        <input
          id="c-name"
          value={name}
          readOnly={editing}
          onChange={(e) => setName(e.target.value)}
          placeholder="Example: Science"
          className={`${inputClass} ${editing ? "bg-slate-50 text-slate-600" : ""}`}
        />
        {editing && (
          <p className="mt-1 text-xs text-slate-500">
            The name cannot be changed, because students and teachers are linked to it.
          </p>
        )}
      </div>
      <div>
        <label htmlFor="c-fee" className="mb-1.5 block text-sm font-medium">
          Monthly fee (LKR)
        </label>
        <input
          id="c-fee"
          inputMode="numeric"
          value={fee}
          onChange={(e) => setFee(e.target.value)}
          placeholder="3000"
          className={inputClass}
        />
        {editing && (
          <p className="mt-1 text-xs text-slate-500">
            A new fee applies to students added from now on. Payments already recorded keep their amount.
          </p>
        )}
      </div>
      <div>
        <label htmlFor="c-desc" className="mb-1.5 block text-sm font-medium">
          Description (optional)
        </label>
        <textarea
          id="c-desc"
          rows={3}
          maxLength={200}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={`${inputClass} resize-y`}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {editing ? "Save changes" : "Create course"}
        </button>
      </div>
    </form>
  );
}
