"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";

export interface Burst {
  id: number;
  x: number;
  y: number;
  big?: boolean;
}

const COLORS = ["var(--accent)", "var(--med)", "var(--low)", "#3b9eff", "#7b61ff"];

function Particles({ burst }: { burst: Burst }) {
  const count = burst.big ? 70 : 16;
  const parts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const dist = (burst.big ? 220 : 60) + Math.random() * (burst.big ? 260 : 50);
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - (burst.big ? 80 : 20),
          rot: Math.random() * 540 - 270,
          color: COLORS[i % COLORS.length],
          w: burst.big ? 8 + Math.random() * 6 : 5 + Math.random() * 3,
          round: Math.random() > 0.5,
        };
      }),
    [burst.big, count],
  );
  return (
    <>
      {parts.map((p, i) => (
        <motion.span
          key={i}
          className="pointer-events-none fixed z-50 block"
          style={{ left: burst.x, top: burst.y, width: p.w, height: p.round ? p.w : p.w * 0.45, background: p.color, borderRadius: p.round ? 999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{ x: p.dx, y: [0, p.dy, p.dy + (burst.big ? 260 : 40)], opacity: [1, 1, 0], rotate: p.rot, scale: 0.6 }}
          transition={{ duration: burst.big ? 1.8 : 0.8, ease: [0.2, 0.7, 0.3, 1] }}
        />
      ))}
    </>
  );
}

export default function Confetti({ bursts }: { bursts: Burst[] }) {
  return (
    <AnimatePresence>
      {bursts.map((b) => (
        <Particles key={b.id} burst={b} />
      ))}
    </AnimatePresence>
  );
}
