"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { LISTS, Task } from "@/lib/tasks";

interface Props {
  task: Task | null;
  onClose: () => void;
  onComplete: (t: Task) => void;
  onLogMinutes: (t: Task, minutes: number) => void;
}

const PRESETS = [15, 25, 50];
const R = 130;
const C = 2 * Math.PI * R;

function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    [659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.2);
    });
  } catch {
    /* sound is optional */
  }
}

/** Full-screen focus timer. The sun rises across the sky as the session runs. */
export default function FocusMode(props: Props) {
  return <AnimatePresence>{props.task && <FocusPanel key={props.task.id} {...props} task={props.task} />}</AnimatePresence>;
}

function FocusPanel({ task, onClose, onComplete, onLogMinutes }: Props & { task: Task }) {
  const reduce = useReducedMotion();
  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const endAt = useRef(0);
  const focused = useRef(0); // seconds focused, not yet logged
  const lastTick = useRef(0);

  const total = minutes * 60;
  const progress = 1 - left / total;

  const flush = useCallback(() => {
    const m = Math.floor(focused.current / 60);
    if (m > 0) {
      onLogMinutes(task, m);
      focused.current -= m * 60;
    }
  }, [onLogMinutes, task]);

  useEffect(() => {
    if (!running) return;
    lastTick.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      focused.current += (now - lastTick.current) / 1000;
      lastTick.current = now;
      const rem = Math.max(0, Math.round((endAt.current - now) / 1000));
      setLeft(rem);
      if (rem === 0) {
        setRunning(false);
        setFinished(true);
        chime();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (finished) flush();
  }, [finished, flush]);

  const close = useCallback(() => {
    flush();
    onClose();
  }, [flush, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === " " && (e.target as HTMLElement).tagName !== "BUTTON") {
        e.preventDefault();
        toggleRun();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggleRun = () => {
    if (finished) return;
    if (running) {
      setRunning(false);
      flush();
    } else {
      endAt.current = Date.now() + left * 1000;
      setRunning(true);
    }
  };

  const pick = (m: number) => {
    setRunning(false);
    setFinished(false);
    setMinutes(m);
    setLeft(m * 60);
  };

  const reset = () => pick(minutes);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  // sun path: an arc from bottom-left to the top of the sky
  const sunX = 15 + progress * 70; // percent
  const sunY = 85 - Math.sin(progress * Math.PI * 0.5 + 0.0001) * 65; // percent

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Focus mode: ${task.title}`}
      className="fixed inset-0 z-50 overflow-y-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* sky */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, var(--sky-1), var(--sky-2))" }} />
      <motion.div
        aria-hidden
        className="absolute h-40 w-40 rounded-full"
        style={{ background: "var(--sun)", boxShadow: "0 0 120px 60px color-mix(in srgb, var(--sun) 55%, transparent)", translateX: "-50%", translateY: "-50%" }}
        animate={{ left: `${sunX}%`, top: `${sunY}%`, scale: running && !reduce ? [1, 1.06, 1] : 1 }}
        transition={{ left: { duration: 1, ease: "linear" }, top: { duration: 1, ease: "linear" }, scale: { duration: 4, repeat: Infinity } }}
      />
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-[38vh] w-full" viewBox="0 0 800 260" preserveAspectRatio="none">
        <path d="M0 120 C 140 70, 260 110, 400 90 S 640 50, 800 100 L800 260 L0 260Z" fill="var(--hill-1)" />
        <path d="M0 170 C 180 120, 320 160, 470 140 S 700 120, 800 160 L800 260 L0 260Z" fill="var(--hill-2)" />
        <path d="M0 215 C 200 185, 400 220, 580 200 S 760 205, 800 210 L800 260 L0 260Z" fill="var(--hill-3)" />
      </svg>

      <div className="relative flex min-h-full flex-col items-center justify-center px-4 py-16">
        <button
          type="button"
          onClick={close}
          aria-label="Leave Focus mode"
          className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-xl bg-card-solid/70 text-ink backdrop-blur hover:bg-card-solid sm:right-8 sm:top-8"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <motion.div
          initial={{ y: 30, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 30, opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 220, damping: 26, delay: 0.05 }}
          className="w-full max-w-md rounded-[32px] border border-line bg-card-solid/80 p-6 text-center shadow-soft backdrop-blur-xl sm:p-8"
        >
          <p className="text-[13px] font-semibold text-muted">Focusing on</p>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight [text-wrap:balance]">{task.title}</h2>
          <span
            className="mt-2 inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium"
            style={{ background: `color-mix(in srgb, ${LISTS[task.list].color} 14%, transparent)`, color: LISTS[task.list].color }}
          >
            <i className="h-1.5 w-1.5 rounded-full" style={{ background: LISTS[task.list].color }} />
            {task.list}
            {!!task.focusMin && <span className="text-muted">· {task.focusMin}m so far</span>}
          </span>

          <div className="relative mx-auto mt-6 aspect-square w-full max-w-[290px]">
            <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="150" cy="150" r={R} fill="none" stroke="var(--line)" strokeWidth="12" />
              <motion.circle
                cx="150"
                cy="150"
                r={R}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={C}
                animate={{ strokeDashoffset: C * (1 - progress) }}
                transition={{ duration: 0.4, ease: "linear" }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <AnimatePresence mode="wait">
                  {finished ? (
                    <motion.div key="done" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="px-6">
                      <div className="font-display text-3xl font-bold">Nice work.</div>
                      <div className="mt-1 text-sm text-muted">{minutes} minutes of focus</div>
                    </motion.div>
                  ) : (
                    <motion.div key="time" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-[64px] font-bold leading-none tabular-nums tracking-tight">
                      {mm}:{ss}
                    </motion.div>
                  )}
                </AnimatePresence>
                {!finished && <div className="mt-2 text-sm text-muted">{running ? "Stay with it" : left === total ? "Ready when you are" : "Paused"}</div>}
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-center gap-1 rounded-xl bg-line/60 p-1">
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === minutes}
                onClick={() => pick(m)}
                className={`relative h-9 flex-1 rounded-lg text-sm font-medium ${m === minutes ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                {m === minutes && <motion.span layoutId="focus-preset" className="absolute inset-0 rounded-lg bg-card-solid shadow-sm" />}
                <span className="relative">{m} min</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            {finished ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={reset}
                className="h-12 flex-1 rounded-2xl border border-line bg-card-solid font-semibold"
              >
                Another round
              </motion.button>
            ) : (
              <>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleRun}
                  className="h-12 flex-1 rounded-2xl bg-accent font-semibold text-accent-ink shadow-[0_10px_30px_-10px_var(--accent)]"
                >
                  {running ? "Pause" : left === total ? "Start focus" : "Resume"}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={reset}
                  aria-label="Reset timer"
                  className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-card-solid text-muted hover:text-ink"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" />
                    <path d="M4 4v4.5h4.5" />
                  </svg>
                </motion.button>
              </>
            )}
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              flush();
              onComplete(task);
            }}
            className="mt-2 h-12 w-full rounded-2xl bg-ink font-semibold text-bg"
          >
            Mark task done
          </motion.button>
          <p className="mt-3 text-[12px] text-muted">Space to start or pause · Esc to leave</p>
        </motion.div>
      </div>
    </motion.div>
  );
}
