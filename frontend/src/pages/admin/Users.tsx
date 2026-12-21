import { setMockPassword } from "../../api/auth.api";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, KeyRound, Plus, Search, ShieldCheck, UserCog } from "lucide-react";
import { Modal } from "../../components/Modal";
import { generatePassword, userStore, useStaffUsers, type StaffRole, type StaffUser } from "../../data/userStore";

// Sample data only. Set to false once this page is connected to real data to hide the "Sample data" badge.
const IS_SAMPLE_DATA = false;

type ModalState =
  | null
  | { kind: "credentials"; name: string; username: string; password: string; title: string }
  | { kind: "reset"; user: StaffUser }
  | { kind: "toggle"; user: StaffUser };

const roleLabel: Record<StaffRole, string> = { OFFICE: "Office staff", ADMIN: "Admin" };

function fmtDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

function RoleBadge({ role }: { role: StaffRole }) {
  const tone = role === "ADMIN" ? "bg-violet-50 text-violet-700" : "bg-sky-50 text-sky-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{roleLabel[role]}</span>;
}

function StatusPill({ active }: { active: boolean }) {
  return active ? (
    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">Active</span>
  ) : (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Inactive</span>
  );
}

function CredentialsBox({
  name,
  username,
  password,
  onDone,
}: {
  name: string;
  username: string;
  password: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Username: ${username}\nPassword: ${password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Give these login details to <span className="font-semibold text-slate-900">{name}</span>. The password is shown
        only now and can't be viewed again, but you can always reset it.
      </p>
      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Username</span>
          <span className="font-mono font-semibold">{username}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Password</span>
          <span className="font-mono font-semibold">{password}</span>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          onClick={onDone}
          className="rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const users = useStaffUsers();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | StaffRole>("ALL");
  const [modal, setModal] = useState<ModalState>(null);
  const [notice, setNotice] = useState("");

  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      users.filter((u) => {
        const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
        const matchesQuery = !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
        return matchesRole && matchesQuery;
      }),
    [users, q, roleFilter],
  );

  const officeCount = users.filter((u) => u.role === "OFFICE").length;
  const adminCount = users.filter((u) => u.role === "ADMIN").length;

  function resetPassword(user: StaffUser) {
    // Sample only: with the backend, this calls the API and the server saves the new password (hashed).
    const password = generatePassword();
    setMockPassword("staff", user.id, password);
    setModal({ kind: "credentials", name: user.name, username: user.username, password, title: "Password reset" });
  }

  function toggleStatus(user: StaffUser) {
    const error = userStore.setStatus(user.id, user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
    setModal(null);
    setNotice(error ?? `${user.name} is now ${user.status === "ACTIVE" ? "inactive" : "active"}.`);
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="sr-only">Staff accounts</h1>
            {IS_SAMPLE_DATA && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                Sample data
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">Create and manage logins for office staff and admins.</p>
        </div>
        <Link
          to="/admin/users/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus size={15} />
          Add account
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm">
        <div className="bg-white p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
            <UserCog size={15} /> Office staff
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums sm:text-2xl">{officeCount}</p>
        </div>
        <div className="bg-white p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
            <ShieldCheck size={15} /> Admins
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums sm:text-2xl">{adminCount}</p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-100 px-3 py-2.5 text-sm text-slate-700">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} className="text-xs font-semibold text-slate-500 hover:text-slate-900">
            Dismiss
          </button>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or username"
              aria-label="Search accounts"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "ALL" | StaffRole)}
            aria-label="Filter by role"
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-400"
          >
            <option value="ALL">All roles</option>
            <option value="OFFICE">Office staff</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>

        {shown.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No accounts match your search.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {shown.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">
                  {u.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{u.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {u.username} &middot; Created {fmtDate(u.createdAt)}
                  </p>
                </div>
                <RoleBadge role={u.role} />
                <StatusPill active={u.status === "ACTIVE"} />
                <div className="flex gap-2">
                  <button
                    onClick={() => setModal({ kind: "reset", user: u })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <KeyRound size={13} />
                    Reset password
                  </button>
                  <button
                    onClick={() => setModal({ kind: "toggle", user: u })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      u.status === "ACTIVE"
                        ? "border-red-200 text-red-700 hover:bg-red-50"
                        : "border-green-200 text-green-700 hover:bg-green-50"
                    }`}
                  >
                    {u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {modal?.kind === "credentials" && (
        <Modal title={modal.title} onClose={() => setModal(null)}>
          <CredentialsBox name={modal.name} username={modal.username} password={modal.password} onDone={() => setModal(null)} />
        </Modal>
      )}

      {modal?.kind === "reset" && (
        <Modal title="Reset password" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              A new password will be created for <span className="font-semibold text-slate-900">{modal.user.name}</span>.
              Their old password will stop working.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModal(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => resetPassword(modal.user)}
                className="rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
              >
                Reset password
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal?.kind === "toggle" && (
        <Modal title={modal.user.status === "ACTIVE" ? "Deactivate account" : "Activate account"} onClose={() => setModal(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {modal.user.status === "ACTIVE"
                ? `${modal.user.name} will no longer be able to log in. Their records are kept, and you can activate them again later.`
                : `${modal.user.name} will be able to log in again.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModal(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => toggleStatus(modal.user)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium text-white shadow-sm transition ${
                  modal.user.status === "ACTIVE" ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {modal.user.status === "ACTIVE" ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

