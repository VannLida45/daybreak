"use client";

import { useEffect, useState } from "react";

export type Priority = "high" | "med" | "low";
export type ListName = "Personal" | "Work" | "Errands";

export interface Task {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  list: ListName;
  due: string; // yyyy-mm-dd or ""
  created: number;
  focusMin?: number; // minutes spent in Focus mode
}

export const LISTS: Record<ListName, { color: string }> = {
  Personal: { color: "#3b9eff" },
  Work: { color: "#7b61ff" },
  Errands: { color: "#12a594" },
};

export const PRIORITY: Record<Priority, { label: string; varName: string; rank: number }> = {
  high: { label: "High", varName: "var(--high)", rank: 0 },
  med: { label: "Medium", varName: "var(--med)", rank: 1 },
  low: { label: "Low", varName: "var(--low)", rank: 2 },
};

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return ymd(d);
};

export function formatDue(due: string): string {
  if (!due) return "";
  if (due === today()) return "Today";
  if (due === addDays(1)) return "Tomorrow";
  if (due === addDays(-1)) return "Yesterday";
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function sampleTasks(): Task[] {
  const now = Date.now();
  const rows: [string, Priority, ListName, string, boolean][] = [
    ["Reply to the design review notes", "high", "Work", today(), false],
    ["Pick up groceries for the week", "med", "Errands", today(), false],
    ["Draft Q1 planning outline", "high", "Work", addDays(3), false],
    ["Book a dentist appointment", "med", "Personal", addDays(2), false],
    ["Renew library books", "low", "Errands", addDays(-1), false],
    ["Go for a 30-minute run", "low", "Personal", "", true],
  ];
  return rows.map(([title, priority, list, due, done], i) => ({
    id: uid() + i, title, priority, list, due, done, created: now - i,
  }));
}

const KEY = "daybreak.tasks.v1";

/** Tasks kept in this browser's localStorage. `ready` is false until loaded (avoids hydration mismatch). */
export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      setTasks(raw ? (JSON.parse(raw) as Task[]) : sampleTasks());
    } catch {
      setTasks(sampleTasks());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(tasks));
    } catch {
      /* storage unavailable: keep working in memory */
    }
  }, [tasks, ready]);

  return { tasks, setTasks, ready };
}
