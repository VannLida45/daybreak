"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect } from "react";

interface Props {
  pct: number;
  hello: string;
  dateLabel: string;
  headline: string;
  stats: { label: string; value: number; color: string }[];
}

/** The sun climbs the sky as the day's tasks get done. */
export default function SunriseHero({ pct, hello, dateLabel, headline, stats }: Props) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const sunY = useTransform(mv, [0, 100], [215, 70]);
  const glow = useTransform(mv, [0, 100], [0.25, 0.75]);
  const pctText = useTransform(mv, (v) => `${Math.round(v)}%`);

  useEffect(() => {
    const c = animate(mv, pct, { type: "spring", stiffness: 40, damping: 14 });
    return () => c.stop();
  }, [pct, mv]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 26 }}
      className="relative overflow-hidden rounded-[28px] border border-line shadow-soft"
      aria-label="Today's progress"
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 800 260" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--sky-1)" />
            <stop offset="100%" stopColor="var(--sky-2)" />
          </linearGradient>
          <radialGradient id="sunglow">
            <stop offset="0%" stopColor="var(--sun)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--sun)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="260" fill="url(#sky)" />
        <motion.circle cx="610" r="120" fill="url(#sunglow)" style={{ cy: sunY, opacity: glow }} />
        <motion.circle cx="610" r="38" fill="var(--sun)" style={{ cy: sunY }} />
        {/* clouds */}
        {[
          { x: 120, y: 50, s: 1, d: 60 },
          { x: 430, y: 34, s: 0.7, d: 80 },
        ].map((c, i) => (
          <motion.g
            key={i}
            animate={reduce ? undefined : { x: [0, 40, 0] }}
            transition={{ duration: c.d, repeat: Infinity, ease: "easeInOut" }}
            opacity="0.7"
          >
            <g transform={`translate(${c.x} ${c.y}) scale(${c.s})`} fill="var(--cloud)">
              <ellipse cx="0" cy="10" rx="46" ry="12" />
              <ellipse cx="-14" cy="2" rx="20" ry="14" />
              <ellipse cx="12" cy="-2" rx="24" ry="18" />
            </g>
          </motion.g>
        ))}
        <path d="M0 190 C 120 150, 240 170, 360 160 S 620 120, 800 165 L800 260 L0 260Z" fill="var(--hill-1)" />
        <path d="M0 215 C 160 180, 300 205, 440 190 S 680 175, 800 205 L800 260 L0 260Z" fill="var(--hill-2)" />
        <path d="M0 240 C 200 215, 380 238, 560 225 S 740 230, 800 236 L800 260 L0 260Z" fill="var(--hill-3)" />
      </svg>

      <div className="relative grid gap-6 p-6 pb-14 sm:p-8 sm:pb-16md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <p className="text-[14px] font-semibold text-ink/70">{dateLabel || " "}</p>
          <h1 className="mt-1 font-display text-[clamp(30px,4.6vw,48px)] font-bold leading-[1.04] tracking-tight [text-wrap:balance]">
            {hello || "Hello"}.
            <br />
            <span className="text-ink/60">{headline}</span>
          </h1>
        </div>
        <div className="flex items-center gap-5 self-end rounded-2xl bg-card-solid/75 px-5 py-4 backdrop-blur-md">
          <div>
            <motion.div className="font-display text-4xl font-bold tabular-nums leading-none">{pctText}</motion.div>
            <div className="mt-1 text-[12px] font-medium text-muted">of the day done</div>
          </div>
          <dl className="grid gap-1 border-l border-line pl-5 text-sm">
            {stats.map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <i className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                <dt className="w-[72px] text-muted">{s.label}</dt>
                <dd className="font-display font-semibold tabular-nums">
                  <motion.span key={s.value} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
                    {s.value}
                  </motion.span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </motion.section>
  );
}
