"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { formatDue, LISTS, PRIORITY, Task, today } from "@/lib/tasks";

interface Props {
  task: Task;
  index: number;
  onToggle: (t: Task, at: { x: number; y: number }) => void;
  onRename: (t: Task, title: string) => void;
  onDelete: (t: Task) => void;
  onFocus: (t: Task) => void;
}

export default function TaskItem({ task, index, onToggle, onRename, onDelete, onFocus }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);
  const late = task.due && !task.done && task.due < today();

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const finish = (save: boolean) => {
    const v = draft.trim();
    if (save && v && v !== task.title) onRename(task, v);
    else setDraft(task.title);
    setEditing(false);
  };

  return (
    <motion.li
      layout
      layoutId={task.id}
      initial={{ opacity: 0, y: -14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(index * 0.04, 0.3), type: "spring", stiffness: 380, damping: 30 } }}
      exit={{ opacity: 0, x: 80, scale: 0.95, transition: { duration: 0.22 } }}
      whileHover={{ y: -2 }}
      className="group relative flex items-center gap-4 rounded-2xl border border-line bg-card-solid/90 px-4 py-3.5 shadow-soft backdrop-blur"
    >
      {/* priority edge glow */}
      <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-full" style={{ background: PRIORITY[task.priority].varName, opacity: task.done ? 0.25 : 1 }} />

      <motion.button
        type="button"
        whileTap={{ scale: 0.8 }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onToggle(task, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }}
        aria-label={task.done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full"
      >
        <motion.span
          className="grid h-7 w-7 place-items-center rounded-full border-2"
          animate={{
            backgroundColor: task.done ? "var(--accent)" : "rgba(0,0,0,0)",
            borderColor: task.done ? "var(--accent)" : "var(--line)",
          }}
          transition={{ duration: 0.2 }}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="var(--accent-ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: task.done ? 1 : 0 }} transition={{ duration: 0.3, delay: task.done ? 0.08 : 0 }} />
          </svg>
        </motion.span>
      </motion.button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            ref={inputRef}
            id={`edit-${task.id}`}
            aria-label="Edit task"
            value={draft}
            maxLength={200}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finish(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") finish(true);
              if (e.key === "Escape") finish(false);
            }}
            className="w-full rounded-lg border border-accent bg-transparent px-2 py-1 text-base outline-none"
          />
        ) : (
          <button type="button" onDoubleClick={() => setEditing(true)} className="relative block max-w-full text-left">
            <motion.span animate={{ color: task.done ? "var(--muted)" : "var(--ink)" }} className="break-words font-medium">
              {task.title}
            </motion.span>
            <motion.span
              aria-hidden
              className="absolute left-0 top-1/2 h-[2px] w-full origin-left rounded bg-muted"
              initial={false}
              animate={{ scaleX: task.done ? 1 : 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            />
          </button>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium">
          <span
            className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5"
            style={{ background: `color-mix(in srgb, ${LISTS[task.list].color} 14%, transparent)`, color: LISTS[task.list].color }}
          >
            <i className="h-1.5 w-1.5 rounded-full" style={{ background: LISTS[task.list].color }} />
            {task.list}
          </span>
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-line/70 px-2.5 text-muted">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill={PRIORITY[task.priority].varName} stroke={PRIORITY[task.priority].varName} strokeWidth="2" strokeLinejoin="round">
              <path d="M5 21V4h11l-2 4 2 4H5" />
            </svg>
            {PRIORITY[task.priority].label}
          </span>
          {!!task.focusMin && (
            <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-accent/12 px-2.5 text-accent">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2.5" />
              </svg>
              {task.focusMin}m focused
            </span>
          )}
          {task.due && (
            <span className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2.5 ${late ? "bg-high/15 text-high" : "bg-line/70 text-muted"}`}>
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <rect x="4" y="5" width="16" height="15" rx="3" />
                <path d="M4 10h16M9 3v4M15 3v4" />
              </svg>
              {late ? `Overdue · ${formatDue(task.due)}` : formatDue(task.due)}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        {!task.done && (
          <IconButton label="Start Focus mode" onClick={() => onFocus(task)}>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
          </IconButton>
        )}
        <IconButton label="Edit task" onClick={() => setEditing(true)}>
          <path d="M4 20h4L19 9l-4-4L4 16z" />
          <path d="M13.5 6.5l4 4" />
        </IconButton>
        <IconButton label="Delete task" danger onClick={() => onDelete(task)}>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
        </IconButton>
      </div>
    </motion.li>
  );
}

function IconButton({ label, danger, onClick, children }: { label: string; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      className={`grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-line ${danger ? "hover:text-high" : "hover:text-ink"}`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </motion.button>
  );
}
