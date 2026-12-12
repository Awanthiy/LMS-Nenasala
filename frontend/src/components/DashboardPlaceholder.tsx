import { LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export function DashboardPlaceholder({ title }: { title: string }) {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-sm text-slate-500">Welcome, {user?.name}</p>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>
    </div>
  );
}
