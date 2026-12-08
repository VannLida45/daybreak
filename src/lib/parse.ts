import { addDays, ListName, Priority, ymd } from "./tasks";

export interface Parsed {
  title: string;
  list?: ListName;
  priority?: Priority;
  due?: string;
}

const LIST_WORDS: Record<string, ListName> = {
  personal: "Personal",
  home: "Personal",
  me: "Personal",
  work: "Work",
  job: "Work",
  office: "Work",
  errands: "Errands",
  errand: "Errands",
  shop: "Errands",
  shopping: "Errands",
};

const PRIO_WORDS: Record<string, Priority> = {
  high: "high", h: "high", urgent: "high", "!!": "high",
  med: "med", medium: "med", m: "med", "!": "med",
  low: "low", l: "low",
};

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const SHORT_DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function nextWeekday(target: number, forceNextWeek: boolean): string {
  const d = new Date();
  let diff = (target - d.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  if (forceNextWeek && diff < 7) diff += 7;
  d.setDate(d.getDate() + diff);
  return ymd(d);
}

/**
 * Reads plain text like "Send report fri #work !high" or "Call mom tomorrow".
 * Recognised words are removed from the title.
 */
export function parseQuickAdd(input: string): Parsed {
  let text = ` ${input} `;
  const out: Parsed = { title: "" };
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => boolean) => {
    const m = text.match(re);
    if (m && fn(m)) text = text.replace(m[0], " ");
  };

  // #list
  take(/\s#([a-z]+)\b/i, (m) => {
    const l = LIST_WORDS[m[1].toLowerCase()];
    if (l) out.list = l;
    return !!l;
  });

  // !priority or !!! style
  take(/\s(!{3}|!high|!h|!urgent|!med|!medium|!m|!low|!l)(?=\s)/i, (m) => {
    const raw = m[1].toLowerCase();
    out.priority = raw === "!!!" ? "high" : PRIO_WORDS[raw.slice(1)];
    return !!out.priority;
  });

  // dates
  take(/\s(today|tonight|this evening)(?=\s)/i, () => ((out.due = addDays(0)), true));
  if (!out.due) take(/\s(tomorrow|tmrw|tmr)(?=\s)/i, () => ((out.due = addDays(1)), true));
  if (!out.due)
    take(/\sin (\d{1,3}) (day|days|week|weeks)(?=\s)/i, (m) => {
      const n = Number(m[1]) * (m[2].startsWith("week") ? 7 : 1);
      out.due = addDays(n);
      return true;
    });
  if (!out.due) take(/\snext week(?=\s)/i, () => ((out.due = addDays(7)), true));
  if (!out.due)
    take(/\s(?:on )?(next )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?=\s)/i, (m) => {
      const w = m[2].toLowerCase();
      let idx = DAYS.indexOf(w);
      if (idx < 0) idx = SHORT_DAYS.indexOf(w.slice(0, 3));
      if (idx < 0) return false;
      out.due = nextWeekday(idx, !!m[1]);
      return true;
    });

  out.title = text.replace(/\s+/g, " ").trim();
  return out;
}
