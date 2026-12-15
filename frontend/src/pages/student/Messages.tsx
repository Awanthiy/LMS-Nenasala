import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useStudentContext } from "../../hooks/useStudentContext";
import { fmtDateTime } from "../../data/studentStore";
import { useNotifications } from "../../data/notificationStore";
import { portalStore, usePortal, visibleMessages } from "../../data/portalStore";

export default function StudentMessages() {
  const student = useStudentContext();
  const messages = useNotifications();
  const portal = usePortal();
  const [openId, setOpenId] = useState<number | null>(null);

  const readIds = portal.read[student.id] ?? [];
  const list = visibleMessages(student, messages);
  const unread = list.filter((m) => !readIds.includes(m.id));

  function toggle(id: number) {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    portalStore.markRead(student.id, [id]);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-sm text-slate-500">
            {unread.length > 0 ? `${unread.length} new` : "You are all caught up"}
          </p>
        </div>
        {unread.length > 0 && (
          <button
            onClick={() =>
              portalStore.markRead(
                student.id,
                list.map((m) => m.id)
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          No messages yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((m) => {
            const isRead = readIds.includes(m.id);
            const open = openId === m.id;
            return (
              <button
                key={m.id}
                onClick={() => toggle(m.id)}
                aria-expanded={open}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition hover:border-brand-300 ${
                  isRead ? "border-slate-200 bg-white" : "border-brand-200 bg-brand-50/50"
                }`}
              >
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Bell size={18} />
                  {!isRead && (
                    <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-red-600 ring-2 ring-white" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`text-sm ${isRead ? "font-medium" : "font-semibold"}`}>{m.title}</span>
                    {m.audience === "COURSE" && m.course && (
                      <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                        {m.course}
                      </span>
                    )}
                  </span>
                  <span
                    className={`mt-1 block whitespace-pre-line text-sm text-slate-600 ${open ? "" : "line-clamp-3"}`}
                  >
                    {m.message}
                  </span>
                  <span className="mt-2 block text-xs text-slate-400">
                    Nenasala office &middot; {fmtDateTime(m.sentAt)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

