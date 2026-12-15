import { useState } from "react";
import { CheckCheck } from "lucide-react";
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
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
          {list.map((m) => {
            const isRead = readIds.includes(m.id);
            const open = openId === m.id;
            return (
              <li key={m.id}>
                <button
                  onClick={() => toggle(m.id)}
                  aria-expanded={open}
                  className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-slate-50"
                >
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${isRead ? "bg-transparent" : "bg-red-600"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`text-sm ${isRead ? "font-medium" : "font-semibold"}`}>{m.title}</p>
                      {m.audience === "COURSE" && m.course && (
                        <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                          {m.course}
                        </span>
                      )}
                    </div>
                    <p className={`mt-1 whitespace-pre-line text-sm text-slate-600 ${open ? "" : "line-clamp-2"}`}>
                      {m.message}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Nenasala office &middot; {fmtDateTime(m.sentAt)}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
