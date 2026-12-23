import { setMockPassword } from "../../api/auth.api";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronLeft, ChevronRight, Copy, Plus, RefreshCw, Eye, Search, ShieldCheck, UserCog, Users, UserX } from "lucide-react";
import { StaffDetail } from "../../components/StaffDetail";
import { Modal } from "../../components/Modal";
import { generatePassword, userStore, useStaffUsers, type StaffRole, type StaffUser } from "../../data/userStore";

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

  const [viewId, setViewId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sort, setSort] = useState<"name" | "newest">("name");
  const [page, setPage] = useState(1);

  const list = shown
    .filter((u) => statusFilter === "ALL" || u.status === statusFilter)
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.createdAt.localeCompare(a.createdAt)));
  const totalPages = Math.max(1, Math.ceil(list.length / 10));
  const safePage = Math.min(page, totalPages);
  const rows = list.slice((safePage - 1) * 10, safePage * 10);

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

  const stats = [
    { label: "Total accounts", value: users.length, icon: Users, tint: "bg-slate-100 text-slate-600" },
    { label: "Office staff", value: officeCount, icon: UserCog, tint: "bg-sky-50 text-sky-600" },
    { label: "Admins", value: adminCount, icon: ShieldCheck, tint: "bg-violet-50 text-violet-600" },
    { label: "Inactive", value: users.filter((u) => u.status !== "ACTIVE").length, icon: UserX, tint: "bg-rose-50 text-rose-600" },
  ];
  const selectClass =
    "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none hover:border-slate-300 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";
  const outline = "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50";

  const viewing = users.find((u) => u.id === viewId);
  const actions = (u: StaffUser) => (
    <div className="flex justify-end">
      <button onClick={() => setViewId(u.id)} aria-label={`View ${u.name}`} className={outline}>
        <Eye size={14} />
        View
      </button>
    </div>
  );

  const person = (u: StaffUser) => (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">
        {u.name.charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{u.name}</p>
        <p className="truncate text-xs text-slate-500">{u.username}</p>
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-6">
      {viewing ? (
        <StaffDetail user={viewing} onBack={() => setViewId(null)} onReset={() => setModal({ kind: "reset", user: viewing })} onToggle={() => setModal({ kind: "toggle", user: viewing })} />
      ) : (
        <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="sr-only">Staff accounts</h1>
          <p className="mt-1 text-sm text-slate-500">Create and manage logins for office staff and admins.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            onClick={() => userStore.reset()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 sm:flex-none"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link
            to="/admin/users/new"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700 sm:flex-none"
          >
            <Plus size={15} />
            Add account
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-sm lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tint }) => (
          <div key={label} className="flex items-start justify-between bg-white p-4 sm:p-5">
            <div>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-3xl">{value}</p>
            </div>
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tint}`}>
              <Icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-100 px-3 py-2.5 text-sm text-slate-700">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} className="text-xs font-semibold text-slate-500">
            Dismiss
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-3 sm:p-4 md:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_160px_160px_160px]">
          <div className="relative md:col-span-3 xl:col-span-1">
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
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as "ALL" | StaffRole)} aria-label="Filter by role" className={selectClass}>
            <option value="ALL">All roles</option>
            <option value="OFFICE">Office staff</option>
            <option value="ADMIN">Admins</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className={selectClass}>
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as "name" | "newest")} aria-label="Sort" className={selectClass}>
            <option value="name">Name A to Z</option>
            <option value="newest">Newest first</option>
          </select>
        </div>

        {list.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">No accounts found.</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 md:hidden">
              {rows.map((u) => (
                <li key={u.id} className="space-y-3 px-4 py-4 text-sm">
                  {person(u)}
                  <div className="flex gap-2">
                    <RoleBadge role={u.role} />
                    <StatusPill active={u.status === "ACTIVE"} />
                  </div>
                  {actions(u)}
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Created</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">{person(u)}</td>
                      <td className="whitespace-nowrap px-5 py-3.5"><RoleBadge role={u.role} /></td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{fmtDate(u.createdAt)}</td>
                      <td className="px-5 py-3.5"><StatusPill active={u.status === "ACTIVE"} /></td>
                      <td className="whitespace-nowrap px-5 py-3.5">{actions(u)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-500 sm:px-5">
          <p>
            Showing {rows.length} of {list.length} accounts
          </p>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(safePage - 1)} disabled={safePage === 1} aria-label="Previous page" className={`${outline} disabled:opacity-40`}>
                <ChevronLeft size={15} />
              </button>
              <span>
                {safePage} / {totalPages}
              </span>
              <button onClick={() => setPage(safePage + 1)} disabled={safePage === totalPages} aria-label="Next page" className={`${outline} disabled:opacity-40`}>
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      </section>
        </>
      )}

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

