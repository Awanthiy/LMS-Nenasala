import { useState } from "react";
import { Building2, CheckCheck, ChevronDown, Inbox } from "lucide-react";
import { fmtDateTime, type Student } from "../data/studentStore";
import { senderLabel, useNotifications, type SentMessage } from "../data/notificationStore";
import { portalStore, usePortal, visibleMessages } from "../data/portalStore";

type Filter = "ALL" | "TEACHERS" | "OFFICE" | "UNREAD";

function dayGroup(iso: string): "Today" | "Yesterday" | "Earlier" {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(new Date(iso))) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return "Earlier";
}

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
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
  const teacher = m.sender === "TEACHER";
  return (
    <li>
      <button
        onClick={onToggle}
        aria-expanded={open}
        className={`flex w-full min-w-0 items-start gap-3 rounded-2xl border p-3 text-left transition hover:border-brand-300 ${
          isRead ? "border-slate-200 bg-white" : "border-brand-200 bg-brand-50/60"
        }`}
      >
        <span
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
            teacher ? "bg-sky-50 text-sky-700" : "bg-brand-50 text-brand-700"
          }`}
        >
          {teacher ? initials(m.senderName) : <Building2 size={17} />}
          {!isRead && (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-red-600 ring-2 ring-white" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className={`text-sm ${isRead ? "font-medium" : "font-semibold"}`}>{m.title}</span>
            {m.audience === "COURSE" && m.course && (
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                {m.course}
              </span>
            )}
          </span>
          <span className={`mt-0.5 block text-sm text-slate-600 ${open ? "whitespace-pre-line" : "line-clamp-2"}`}>
            {m.message}
          </span>
          <span className="mt-1.5 block truncate text-xs text-slate-400">
            {senderLabel(m)} &middot; {fmtDateTime(m.sentAt)}
          </span>
        </span>
      </button>
    </li>
  );
}

export function MessagesPanel({ student }: { student: Student }) {
  const messages = useNotifications();
  const portal = usePortal();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openId, setOpenId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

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

  const groups = (["Today", "Yesterday", "Earlier"] as const)
    .map((label) => ({ label, items: shown.filter((m) => dayGroup(m.sentAt) === label) }))
    .filter((g) => g.items.length > 0);

  function toggle(id: number) {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    portalStore.markRead(student.id, [id]);
  }

  const chips: { key: Filter; label: string }[] = [
    { key: "ALL", label: "All" },
    { key: "TEACHERS", label: "Teachers" },
    { key: "OFFICE", label: "Office" },
    { key: "UNREAD", label: "Unread" },
  ];

  return (
    <section className="min-w-0 rounded-3xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-20">
      <button
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 p-4 text-left lg:pointer-events-none lg:p-5"
      >
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Inbox size={18} />
          {unread.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-red-600 ring-2 ring-white" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Messages</span>
          <span className="block text-xs text-slate-500">
            {unread.length > 0 ? `${unread.length} new` : "You are all caught up"}
          </span>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-slate-400 transition lg:hidden ${expanded ? "rotate-180" : ""}`} />
      </button>

      <div className={`${expanded ? "block" : "hidden"} border-t border-slate-100 p-4 pt-3 lg:block lg:p-5 lg:pt-4`}>
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((c) => {
            const active = filter === c.key;
            return (
              <button
                key={c.key}
                onClick={() => setFilter(c.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                }`}
              >
                {c.label}
                <span className={`rounded-full px-1.5 ${active ? "bg-white/25" : "bg-slate-100"}`}>
                  {counts[c.key]}
                </span>
              </button>
            );
          })}
        </div>

        {unread.length > 0 && (
          <button
            onClick={() =>
              portalStore.markRead(
                student.id,
                list.map((m) => m.id)
              )
            }
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
          >
            <CheckCheck size={14} />
            Mark all as read
          </button>
        )}

        <div className="mt-3 max-h-[60vh] space-y-4 overflow-y-auto pr-1 lg:max-h-[calc(100vh-19rem)]">
          {groups.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
              {list.length === 0 ? "No messages yet." : "No messages here."}
            </p>
          ) : (
            groups.map((g) => (
              <div key={g.label}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{g.label}</h3>
                <ul className="space-y-2">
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
            ))
          )}
        </div>
      </div>
    </section>
  );
}
