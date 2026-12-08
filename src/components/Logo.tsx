"use client";

import { motion } from "framer-motion";
import { useId } from "react";

/** Daybreak mark: a sun rising over the horizon, with the horizon drawn as a checkmark. */
export function LogoMark({ size = 40, animated = true }: { size?: number; animated?: boolean }) {
  const u = useId().replace(/:/g, "");
  const bg = `bg${u}`, sun = `sun${u}`, clip = `clip${u}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Daybreak logo">
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff7a59" />
          <stop offset="100%" stopColor="#ff4d6d" />
        </linearGradient>
        <linearGradient id={sun} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff6d6" />
          <stop offset="100%" stopColor="#ffd166" />
        </linearGradient>
        <clipPath id={clip}>
          <rect width="48" height="48" rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="48" height="48" fill={`url(#${bg})`} />
        <motion.g
          initial={animated ? { y: 10, opacity: 0 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.1 }}
        >
          {/* rays */}
          {[-60, -30, 0, 30, 60].map((a) => (
            <line key={a} x1="24" y1="14" x2="24" y2="9.5" stroke="#fff6d6" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${a} 24 27)`} />
          ))}
          <circle cx="24" cy="27" r="9" fill={`url(#${sun})`} />
        </motion.g>
        {/* ground below the horizon */}
        <path d="M0 31 L15 31 L21 37 L33 25 L48 25 L48 48 L0 48 Z" fill="#c9184a" opacity="0.55" />
        {/* horizon = checkmark */}
        <motion.path
          d="M5 31 L15 31 L21 37 L33 25 L43 25"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={animated ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: 0.35, ease: "easeOut" }}
        />
      </g>
    </svg>
  );
}

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={compact ? 34 : 40} />
      <div className="leading-none">
        <div className="font-display text-[19px] font-bold tracking-tight">Daybreak</div>
        {!compact && <div className="mt-1 text-[12px] font-medium text-muted">Plan the day. Watch it rise.</div>}
      </div>
    </div>
  );
}
