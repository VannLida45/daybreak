"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Background from "./Background";
import Confetti, { Burst } from "./Confetti";
import Logo from "./Logo";
import SunriseHero from "./SunriseHero";
import TaskItem from "./TaskItem";
import FocusMode from "./FocusMode";
import { parseQuickAdd } from "@/lib/parse";
import { addDays, formatDue, LISTS, ListName, Priority, PRIORITY, sampleTasks, Task, today, uid, useTasks } from "@/lib/tasks";

type SmartView = "today" | "upcoming" | "all" | "done";
type View = SmartView | ListName;

const LIST_NAMES = Object.keys(LISTS) as ListName[];
const spring = { type: "spring" as const, stiffness: 420, damping: 32 };

const ICONS: Record<SmartView, React.ReactNode> = {
  today: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </>
  ),
  upcoming: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  all: <path d="M4 6h16M4 12h16M4 18h10" />,
  done: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.3l2.4 2.4 4.8-5" />
    </>
  ),
};
const SMART: { id: SmartView; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "all", label: "All tasks" },
  { id: "done", label: "Completed" },
];

const GROUP_ORDER = ["Overdue", "Today", "Tomorrow", "Later", "Someday", "Completed"] as const;
type Group = (typeof GROUP_ORDER)[number];
const GROUP_COLOR: Record<Group, string> = {
  Overdue: "var(--high)",
  Today: "var(--accent)",
  Tomorrow: "var(--med)",
  Later: "#3b9eff",
  Someday: "var(--muted)",
  Completed: "var(--low)",
};

function bucket(t: Task): Group {
  if (t.done) return "Completed";
  if (!t.due) return "Someday";
  const d = today();
  if (t.due < d) return "Overdue";
  if (t.due === d) return "Today";
  if (t.due === addDays(1)) return "Tomorrow";
  return "Later";
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function TodoApp() {
  const { tasks, setTasks, ready } = useTasks();
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [newList, setNewList] = useState<ListName>("Personal");
  const [priority, setPriority] = useState<Priority>("med");
  const [due, setDue] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [undo, setUndo] = useState<{ items: Task[]; msg: string } | null>(null);
  const [showCompleted, setShowCompleted] = useState(true);
  const [shake, setShake] = useState(0);
  const [focusId, setFocusId] = useState<string | null>(null);
  const parsed = useMemo(() => parseQuickAdd(title), [title]);
  const [hello, setHello] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setHello(greeting());
    setDateLabel(new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }));
    try {
      const saved = localStorage.getItem("daybreak.theme");
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("daybreak.theme", theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/" || e.key === "n") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the composer's options when clicking elsewhere with nothing typed
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(e.target as Node) && !title.trim()) setComposerOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [title]);

  const fire = useCallback((b: Omit<Burst, "id">) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { ...b, id }]);
    setTimeout(() => setBursts((prev) => prev.filter((x) => x.id !== id)), 2000);
  }, []);

  const counts = useMemo(() => {
    const d = today();
    const open = tasks.filter((t) => !t.done);
    const c: Record<string, number> = {
      today: open.filter((t) => t.due && t.due <= d).length,
      upcoming: open.filter((t) => t.due && t.due > d).length,
      all: open.length,
      done: tasks.length - open.length,
    };
    LIST_NAMES.forEach((n) => (c[n] = open.filter((t) => t.list === n).length));
    return c;
  }, [tasks]);

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.done).length;
    const overdue = tasks.filter((t) => !t.done && t.due && t.due < today()).length;
    const dueToday = tasks.filter((t) => !t.done && t.due === today()).length;
    return { total: tasks.length, done, left: tasks.length - done, overdue, dueToday, pct: tasks.length ? (done / tasks.length) * 100 : 0 };
  }, [tasks]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const d = today();
    const inView = (t: Task) => {
      switch (view) {
        case "today":
          return t.done ? false : !!t.due && t.due <= d;
        case "upcoming":
          return !t.done && !!t.due && t.due > d;
        case "done":
          return t.done;
        case "all":
          return true;
        default:
          return t.list === view;
      }
    };
    const list = tasks
      .filter((t) => inView(t) && (!q || t.title.toLowerCase().includes(q)))
      .sort(
        (a, b) =>
          PRIORITY[a.priority].rank - PRIORITY[b.priority].rank ||
          (a.due || "9999").localeCompare(b.due || "9999") ||
          b.created - a.created,
      );
    const map = new Map<Group, Task[]>();
    list.forEach((t) => {
      const g = bucket(t);
      map.set(g, [...(map.get(g) || []), t]);
    });
    return GROUP_ORDER.filter((g) => map.has(g)).map((g) => ({ name: g, items: map.get(g)! }));
  }, [tasks, view, query]);

  const visibleCount = groups.reduce((n, g) => n + g.items.length, 0);

  const viewTitle = SMART.find((s) => s.id === view)?.label ?? view;

  const showUndo = (items: Task[], msg: string) => {
    setUndo({ items, msg });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 5000);
  };

  const pickView = (v: View) => {
    setView(v);
    if (LIST_NAMES.includes(v as ListName)) setNewList(v as ListName);
    if (v === "today") setDue(today());
    else if (due === today()) setDue("");
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const v = parsed.title;
    if (!v) {
      setShake((s) => s + 1);
      inputRef.current?.focus();
      return;
    }
    setTasks((prev) => [
      { id: uid(), title: v, done: false, priority: parsed.priority ?? priority, list: parsed.list ?? newList, due: parsed.due ?? due, created: Date.now() },
      ...prev,
    ]);
    setTitle("");
    setDue(view === "today" ? today() : "");
    if (view === "done") setView("all");
  };

  const toggle = (t: Task, at: { x: number; y: number }) => {
    const next = tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x));
    setTasks(next);
    if (!t.done) {
      fire({ x: at.x, y: at.y });
      if (next.length > 1 && next.every((x) => x.done)) {
        setTimeout(() => fire({ x: window.innerWidth / 2, y: window.innerHeight / 3, big: true }), 250);
      }
    }
  };

  const rename = (t: Task, v: string) => setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, title: v } : x)));
  const remove = (t: Task) => {
    setTasks((prev) => prev.filter((x) => x.id !== t.id));
    showUndo([t], "Task deleted");
  };
  const clearDone = () => {
    const gone = tasks.filter((t) => t.done);
    if (!gone.length) return;
    setTasks((prev) => prev.filter((t) => !t.done));
    showUndo(gone, `${gone.length} completed ${gone.length === 1 ? "task" : "tasks"} cleared`);
  };
  const restore = () => {
    if (!undo) return;
    setTasks((prev) => [...undo.items, ...prev]);
    setUndo(null);
  };

  const headline =
    stats.total === 0 ? "A clear day ahead." : stats.left === 0 ? "Everything's done. Enjoy the light." : `${stats.left} ${stats.left === 1 ? "thing" : "things"} to tackle.`;

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  return (
    <>
      <Background />
      <Confetti bursts={bursts} />

      <div className="mx-auto flex max-w-[1240px] gap-8 px-4 sm:px-6 lg:px-8">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col py-8 lg:flex">
          <Logo />
          <nav className="mt-9 grid gap-1" aria-label="Views">
            {SMART.map((s) => (
              <NavButton key={s.id} active={view === s.id} onClick={() => pickView(s.id)} count={counts[s.id]}>
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[s.id]}
                </svg>
                {s.label}
              </NavButton>
            ))}
          </nav>
          <p className="mb-2 mt-8 px-3 text-[12px] font-semibold text-muted">Lists</p>
          <nav className="grid gap-1" aria-label="Lists">
            {LIST_NAMES.map((n) => (
              <NavButton key={n} active={view === n} onClick={() => pickView(n)} count={counts[n]}>
                <span className="grid h-[18px] w-[18px] place-items-center">
                  <i className="h-2.5 w-2.5 rounded-[4px]" style={{ background: LISTS[n].color }} />
                </span>
                {n}
              </NavButton>
            ))}
          </nav>
          <div className="mt-auto grid gap-3">
            <div className="rounded-2xl border border-line bg-card p-4 text-[13px] text-muted backdrop-blur">
              <p className="font-semibold text-ink">Quick add</p>
              <p className="mt-1">
                Press <kbd className="rounded-md border border-line bg-card-solid px-1.5 py-0.5 font-sans text-[12px] text-ink">/</kbd> anywhere to start a new task.
              </p>
            </div>
            <ThemeToggle theme={theme} onToggle={toggleTheme} wide />
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 pb-28 pt-6 lg:pt-8">
          {/* Mobile header */}
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <Logo compact />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
          <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden [scrollbar-width:none]">
            {[...SMART.map((s) => ({ id: s.id as View, label: s.label })), ...LIST_NAMES.map((n) => ({ id: n as View, label: n }))].map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => pickView(o.id)}
                aria-pressed={view === o.id}
                className={`relative h-10 shrink-0 rounded-full px-4 text-sm font-medium ${view === o.id ? "text-bg" : "border border-line bg-card text-muted"}`}
              >
                {view === o.id && <motion.span layoutId="mchip" className="absolute inset-0 rounded-full bg-ink" transition={spring} />}
                <span className="relative">
                  {o.label} <span className="opacity-60">{counts[o.id]}</span>
                </span>
              </button>
            ))}
          </div>

          <SunriseHero
            pct={ready ? stats.pct : 0}
            hello={hello}
            dateLabel={dateLabel}
            headline={headline}
            stats={[
              { label: "Done", value: stats.done, color: "var(--low)" },
              { label: "Due today", value: stats.dueToday, color: "var(--med)" },
              { label: "Overdue", value: stats.overdue, color: "var(--high)" },
            ]}
          />

          {/* Composer */}
          <motion.form
            ref={composerRef}
            onSubmit={add}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, ...spring }}
            className={`relative z-10 -mt-6 mx-3 rounded-3xl border bg-card-solid p-2.5 shadow-soft transition-colors sm:mx-6 ${composerOpen ? "border-accent/50" : "border-line"}`}
          >
            <motion.div key={shake} animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : undefined} transition={{ duration: 0.4 }} className="flex items-center gap-2">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
              <input
                ref={inputRef}
                id="new-task"
                aria-label="New task"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onFocus={() => setComposerOpen(true)}
                placeholder='Try "Send report fri #work !high"'
                maxLength={200}
                autoComplete="off"
                className="h-12 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted"
              />
              <motion.button
                type="submit"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                className="h-11 shrink-0 rounded-2xl bg-ink px-5 text-[15px] font-semibold text-bg"
              >
                Add
              </motion.button>
            </motion.div>
            <AnimatePresence initial={false}>
              {(parsed.list || parsed.priority || parsed.due) && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap items-center gap-1.5 px-14 pb-1 pt-1 text-[12.5px] font-medium">
                    <span className="inline-flex items-center gap-1 text-muted">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-accent" fill="currentColor">
                        <path d="M12 2l1.8 5.6L19.5 9l-5.7 1.6L12 16l-1.8-5.4L4.5 9l5.7-1.4z" />
                      </svg>
                      Understood:
                    </span>
                    <AnimatePresence mode="popLayout">
                      {parsed.list && (
                        <Chip key={"l" + parsed.list} color={LISTS[parsed.list].color}>
                          {parsed.list}
                        </Chip>
                      )}
                      {parsed.priority && (
                        <Chip key={"p" + parsed.priority} color={PRIORITY[parsed.priority].varName}>
                          {PRIORITY[parsed.priority].label} priority
                        </Chip>
                      )}
                      {parsed.due && (
                        <Chip key={"d" + parsed.due} color="#3b9eff">
                          Due {formatDue(parsed.due)}
                        </Chip>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence initial={false}>
              {composerOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.3, 0.7, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <p className="mt-1 px-1 text-[12.5px] text-muted">
                    Type naturally: <b className="font-semibold text-ink">#work</b>, <b className="font-semibold text-ink">!high</b>,{" "}
                    <b className="font-semibold text-ink">tomorrow</b>, <b className="font-semibold text-ink">fri</b>, <b className="font-semibold text-ink">in 3 days</b>. Or pick below.
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line px-1 pt-3">
                    <Segmented
                      id="list"
                      options={LIST_NAMES.map((n) => ({ id: n, label: n, dot: LISTS[n].color }))}
                      value={newList}
                      onChange={(v) => setNewList(v as ListName)}
                    />
                    <Segmented
                      id="prio"
                      options={(Object.keys(PRIORITY) as Priority[]).map((p) => ({ id: p, label: PRIORITY[p].label, dot: PRIORITY[p].varName }))}
                      value={priority}
                      onChange={(v) => setPriority(v as Priority)}
                    />
                    <div className="flex flex-wrap gap-1 rounded-xl bg-line/60 p-1">
                      {[
                        { l: "Today", v: today() },
                        { l: "Tomorrow", v: addDays(1) },
                      ].map((o) => (
                        <button
                          key={o.l}
                          type="button"
                          onClick={() => setDue(due === o.v ? "" : o.v)}
                          aria-pressed={due === o.v}
                          className={`h-9 rounded-lg px-3 text-sm font-medium ${due === o.v ? "bg-card-solid text-ink shadow-sm" : "text-muted hover:text-ink"}`}
                        >
                          {o.l}
                        </button>
                      ))}
                      <input
                        id="due"
                        type="date"
                        aria-label="Due date"
                        value={due}
                        onChange={(e) => setDue(e.target.value)}
                        className="h-9 rounded-lg bg-transparent px-2 text-sm text-ink outline-none"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.form>

          {/* Section title + search */}
          <div className="mb-4 mt-9 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight">{viewTitle}</h2>
              <p className="text-sm text-muted">
                {visibleCount} {visibleCount === 1 ? "task" : "tasks"}
                {query && ` matching “${query}”`}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                id="search"
                type="search"
                aria-label="Search tasks"
                placeholder="Search tasks"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-card pl-10 pr-3 text-base outline-none backdrop-blur focus:border-accent"
              />
            </div>
          </div>

          {!ready && (
            <div className="grid gap-2.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[78px] animate-pulse rounded-2xl border border-line bg-card" />
              ))}
            </div>
          )}

          <LayoutGroup>
            <div className="grid gap-7">
              <AnimatePresence initial={false}>
                {ready &&
                  groups.map((g) => {
                    const collapsible = g.name === "Completed" && view !== "done";
                    const open = !collapsible || showCompleted;
                    return (
                      <motion.section key={g.name} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <div className="mb-2.5 flex items-center justify-between px-1">
                          <button
                            type="button"
                            disabled={!collapsible}
                            onClick={() => setShowCompleted((s) => !s)}
                            className="flex h-8 items-center gap-2 text-[13px] font-semibold"
                            aria-expanded={collapsible ? open : undefined}
                          >
                            <i className="h-2 w-2 rounded-full" style={{ background: GROUP_COLOR[g.name] }} />
                            <span style={{ color: g.name === "Overdue" ? "var(--high)" : undefined }}>{g.name}</span>
                            <span className="rounded-full bg-line px-2 py-0.5 text-[11px] text-muted tabular-nums">{g.items.length}</span>
                            {collapsible && (
                              <motion.svg animate={{ rotate: open ? 0 : -90 }} viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                                <path d="M6 9l6 6 6-6" />
                              </motion.svg>
                            )}
                          </button>
                          {g.name === "Completed" && (
                            <button type="button" onClick={clearDone} className="h-8 rounded-lg px-2 text-[13px] font-medium text-muted hover:text-high">
                              Clear all
                            </button>
                          )}
                        </div>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.ul
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="grid gap-2.5"
                            >
                              <AnimatePresence mode="popLayout" initial={false}>
                                {g.items.map((t, i) => (
                                  <TaskItem key={t.id} task={t} index={i} onToggle={toggle} onRename={rename} onDelete={remove} onFocus={(x) => setFocusId(x.id)} />
                                ))}
                              </AnimatePresence>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </motion.section>
                    );
                  })}
              </AnimatePresence>
            </div>
          </LayoutGroup>

          <AnimatePresence>
            {ready && visibleCount === 0 && (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-3xl border border-dashed border-line bg-card px-6 py-14 text-center backdrop-blur"
              >
                <motion.div
                  className="mx-auto mb-4 w-fit"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                >
                  <svg viewBox="0 0 120 70" className="h-16 w-28" aria-hidden>
                    <circle cx="60" cy="48" r="20" fill="var(--sun)" />
                    <path d="M0 52 C 30 40, 50 50, 70 46 S 100 40, 120 50 L120 70 L0 70Z" fill="var(--hill-2)" />
                    <path d="M0 62 C 40 52, 80 64, 120 58 L120 70 L0 70Z" fill="var(--hill-3)" />
                  </svg>
                </motion.div>
                <h3 className="font-display text-xl font-bold">
                  {tasks.length === 0 ? "Nothing on your plate" : query ? "No matches" : view === "done" ? "Nothing finished yet" : "All clear here"}
                </h3>
                <p className="mt-1 text-muted">
                  {tasks.length === 0
                    ? "Add your first task above, or load a few examples."
                    : query
                      ? "Try a different search."
                      : view === "today"
                        ? "Nothing due today. Pick something from Upcoming, or enjoy the free time."
                        : "Pick another view to see the rest of your tasks."}
                </p>
                {tasks.length === 0 && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setTasks(sampleTasks())}
                    className="mt-5 h-11 rounded-xl bg-ink px-5 font-semibold text-bg"
                  >
                    Add example tasks
                  </motion.button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {ready && visibleCount > 0 && <p className="mt-6 px-1 text-[13px] text-muted">Tip: double-click a task to rename it.</p>}
        </main>
      </div>

      <FocusMode
        task={tasks.find((t) => t.id === focusId) ?? null}
        onClose={() => setFocusId(null)}
        onLogMinutes={(t, m) => setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, focusMin: (x.focusMin || 0) + m } : x)))}
        onComplete={(t) => {
          setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, done: true } : x)));
          fire({ x: window.innerWidth / 2, y: window.innerHeight / 2, big: true });
          setFocusId(null);
        }}
      />

      {/* Undo toast */}
      <AnimatePresence>
        {undo && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 40, x: "-50%", scale: 0.9 }}
            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: 40, x: "-50%", scale: 0.9 }}
            transition={spring}
            className="fixed bottom-6 left-1/2 z-40 flex items-center gap-4 whitespace-nowrap rounded-2xl bg-ink py-2 pl-5 pr-2 text-bg shadow-soft"
          >
            <span className="text-sm">{undo.msg}</span>
            <button type="button" onClick={restore} className="h-9 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink">
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <motion.span
      layout
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.6, opacity: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 26 }}
      className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5"
      style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
    >
      <i className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {children}
    </motion.span>
  );
}

function NavButton({ active, onClick, count, children }: { active: boolean; onClick: () => void; count: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
    >
      {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-card-solid shadow-soft" transition={spring} />}
      <span className="relative flex items-center gap-3">{children}</span>
      <span className={`relative ml-auto text-[13px] tabular-nums ${active ? "text-accent" : ""}`}>{count || ""}</span>
    </button>
  );
}

/** Pill group with a sliding highlight (shared layoutId per group). */
function Segmented({ id, options, value, onChange }: { id: string; options: { id: string; label: string; dot?: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" className="flex flex-wrap gap-1 rounded-xl bg-line/60 p-1">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={`relative flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${active ? "text-ink" : "text-muted hover:text-ink"}`}
          >
            {active && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-lg bg-card-solid shadow-sm" transition={spring} />}
            {o.dot && <i className="relative h-2 w-2 rounded-full" style={{ background: o.dot }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function ThemeToggle({ theme, onToggle, wide }: { theme: "light" | "dark"; onToggle: () => void; wide?: boolean }) {
  const dark = theme === "dark";
  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={{ scale: 0.95 }}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`relative flex h-11 items-center gap-3 overflow-hidden rounded-xl border border-line bg-card backdrop-blur ${wide ? "w-full px-3 text-[14px] font-medium text-muted" : "w-11 justify-center"}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.svg
          key={theme}
          viewBox="0 0 24 24"
          className="h-5 w-5 text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ y: 20, rotate: -90, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -20, rotate: 90, opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {dark ? (
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </>
          )}
        </motion.svg>
      </AnimatePresence>
      {wide && <span>{dark ? "Dark mode" : "Light mode"}</span>}
    </motion.button>
  );
}
