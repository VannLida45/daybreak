"use client";

import { motion, useReducedMotion } from "framer-motion";

const blobs = [
  { color: "var(--blob-1)", size: 520, x: ["-10%", "8%", "-10%"], y: ["-12%", "6%", "-12%"], left: "-8%", top: "-14%", dur: 22 },
  { color: "var(--blob-2)", size: 600, x: ["0%", "-10%", "0%"], y: ["0%", "12%", "0%"], left: "55%", top: "-20%", dur: 26 },
  { color: "var(--blob-3)", size: 460, x: ["0%", "12%", "0%"], y: ["0%", "-10%", "0%"], left: "20%", top: "55%", dur: 30 },
];

/** Slow drifting colour fields behind everything. */
export default function Background() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="grain pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{ background: b.color, width: b.size, height: b.size, left: b.left, top: b.top, opacity: 0.55 }}
          animate={reduce ? undefined : { x: b.x, y: b.y, scale: [1, 1.08, 1] }}
          transition={{ duration: b.dur, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
