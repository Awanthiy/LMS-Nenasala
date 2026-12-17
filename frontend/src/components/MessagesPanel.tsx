import { useState } from "react";
import { CheckCheck, ChevronDown } from "lucide-react";
import { fmtDateTime, type Student } from "../data/studentStore";
import { senderLabel, useNotifications, type SentMessage } from "../data/notificationStore";
import { portalStore, usePortal, visibleMessages } from "../data/portalStore";

type Filter = "ALL" | "TEACHERS" | "OFFICE" | "UNREAD";

const LIMIT = 5;

function dayGroup(iso: string): "Today" | "Yesterday" | "Earlier" {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(new Date(iso))) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return "Earlier";
}

function MessageRow({
  m,
  isRead,
  open,
  onToggle,
}: {
  m: SentMessage;
  isRead: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full min-w-0 items-start gap-3 py-3 text-left hover:bg-slate-50"
      >
        <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${isRead ? "bg-transparent" : "bg-red-600"}`} />
        <span className="min-w-0 flex-1">
          <span className={`block text-sm ${isRead ? "font-medium text-slate-700" : "font-semibold text-slate-900"}`}>
            {m.title}
            {m.audience === "COURSE" && m.course && (
              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                {m.course}
              </span>
            )}
          </span>
          <span className={`mt-0.5 block text-sm text-slate-600 ${open ? "whitespace-pre-line" : "line-clamp-1"}`}>
            {m.message}
          </span>
          <span className="mt-1 block truncate text-xs text-slate-400">
            {senderLabel(m)} &middot; {fmtDateTime(m.sentAt)}
          </span>
        </span>
      </button>
    </li>
  );
}

export function MessagesPanel({ student, page = false }: { student: Student; page?: boolean }) {
  const messages = useNotifications();
  const portal = usePortal();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openId, setOpenId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(page);
  const [showAll, setShowAll] = useState(false);

  const readIds = portal.read[student.id] ?? [];
  const list = visibleMessages(student, messages);
  const unread = list.filter((m) => !readIds.includes(m.id));

  const counts: Record<Filter, number> = {
    ALL: list.length,
    TEACHERS: list.filter((m) => m.sender === "TEACHER").length,
    OFFICE: list.filter((m) => m.sender === "OFFICE").length,
    UNREAD: unread.length,
  };

  const shown = list.filter((m) => {
    if (filter === "TEACHERS") return m.sender === "TEACHER";
    if (filter === "OFFICE") return m.sender === "OFFICE";
    if (filter === "UNREAD") return !readIds.includes(m.id);
    return true;
  });

  const limited = showAll ? shown : shown.slice(0, LIMIT);
  const groups = (["Today", "Yesterday", "Earlier"] as const)
    .map((label) => ({ label, items: limited.filter((m) => dayGroup(m.sentAt) === label) }))
    .filter((g) => g.items.length > 0);

  function toggle(id: number) {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    portalStore.markRead(student.id, [id]);
  }

  const tabs: { key: Filter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "TEACHERS", label: "Teachers" },
    { key: "OFFICE", label: "Office" },
    { key: "UNREAD", label: "Unread" },
  ];

  return (
    <section className={page ? "min-w-0" : "min-w-0 lg:sticky lg:top-24 lg:border-l lg:border-slate-200 lg:pl-8"}>
      <button
        onClick={() => !page && setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 border-y border-slate-200 py-3 text-left lg:pointer-events-none lg:border-0 lg:pt-0"
      >
        <span className="flex items-center gap-2">
          <span className="text-lg font-bold">Messages</span>
          {unread.length > 0 && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
              {unread.length}
            </span>
          )}
        </span>
        <ChevronDown size={18} className={`text-slate-400 transition lg:hidden ${page ? "hidden" : ""} ${expanded ? "rotate-180" : ""}`} />
      </button>

      <div className={`${expanded ? "block" : "hidden"} pt-2 lg:block`}>
        <div className="flex flex-wrap items-end justify-between gap-x-4 border-b border-slate-200">
          <div className="flex flex-wrap gap-x-4" role="tablist" aria-label="Filter messages">
            {tabs.map((t) => {
              const active = filter === t.key;
              return (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(t.key);
                    setShowAll(false);
                  }}
                  className={`-mb-px border-b-2 pb-2 text-sm transition ${
                    active
                      ? "border-brand-600 font-semibold text-slate-900"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t.label} <span className="text-xs text-slate-400">{counts[t.key]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {unread.length > 0 && (
          <div className="flex justify-end pt-2">
            <button
              onClick={() =>
                portalStore.markRead(
                  student.id,
                  list.map((m) => m.id)
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
            >
              <CheckCheck size={14} />
              Mark all as read
            </button>
          </div>
        )}

        {groups.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {list.length === 0 ? "No messages yet." : "No messages here."}
          </p>
        ) : (
          <div className="mt-2 space-y-3">
            {groups.map((g) => (
              <div key={g.label}>
                <h3 className="pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{g.label}</h3>
                <ul className="divide-y divide-slate-100">
                  {g.items.map((m) => (
                    <MessageRow
                      key={m.id}
                      m={m}
                      isRead={readIds.includes(m.id)}
                      open={openId === m.id}
                      onToggle={() => toggle(m.id)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {shown.length > LIMIT && (
          <button
            onClick={() => setShowAll((s) => !s)}
            className="mt-2 text-sm font-medium text-brand-700 hover:underline"
          >
            {showAll ? "Show fewer" : `Show ${shown.length - LIMIT} more`}
          </button>
        )}
      </div>
    </section>
  );
}

