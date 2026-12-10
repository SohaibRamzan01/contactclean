"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, CheckCheck, GitMerge, Table2 } from "lucide-react";

const miniature = [
  ["nORA vALE", "Nora Vale", "07700 900101", "+447700900101"],
  ["ELIAS MERCER", "Elias Mercer", "+1 (202) 555-0102", "+12025550102"],
  ["Amira West", "Amira West", "0300 1234567", "+923001234567"],
  ["elias mercer", "Elias Mercer", "+12025550102", "+12025550102"],
  ["jonah REED", "Jonah Reed", "0415 550103", "+61415550103"],
  ["MILA ROWAN", "Mila Rowan", "07700 900105", "+447700900105"],
];
export function HealingGrid() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const interval = setInterval(() => setPhase((p) => (p + 1) % 9), 1500);
    return () => clearInterval(interval);
  }, [reduced]);
  const stage = reduced ? 8 : phase;
  const merged = stage >= 7;
  return (
    <div
      className="hero-sheet"
      aria-label="Illustrative animation: names and phones are fixed, duplicate contacts merge, and lead scores appear"
    >
      <div className="flex items-center justify-between gap-2 border-b px-4 py-4">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Table2 className="size-4 text-muted-foreground" />A little order. A lot clearer.
        </span>
        <span className="text-xs text-muted-foreground">CSV → CRM</span>
      </div>
      <div className="mini-grid border-b bg-muted/50 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <span>Contact</span>
        <span>Phone</span>
        <span>Score</span>
      </div>
      <div className="min-h-[276px] overflow-hidden">
        {miniature.map((row, i) => {
          const fixed = stage > i;
          return (
            <motion.div
              key={i}
              initial={false}
              animate={{
                opacity: merged && i === 3 ? 0 : 1,
                height: merged && i === 3 ? 0 : 46,
                x: merged && i === 3 ? -12 : 0,
              }}
              transition={{ duration: reduced ? 0 : 0.4, ease: [0.2, 0, 0, 1] }}
              className={`mini-grid border-b font-mono text-[11px] ${fixed ? "mini-fixed" : ""}`}
              aria-hidden="true"
            >
              <span className={fixed ? "text-foreground" : "text-muted-foreground"}>
                {fixed ? row[1] : row[0]}
              </span>
              <span className={fixed ? "text-foreground" : "text-muted-foreground"}>
                {fixed ? row[3] : row[2]}
              </span>
              <span>
                {stage === 8 ? (
                  <motion.span
                    initial={reduced ? false : { scale: 0.98 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                    className="tier tier-a"
                  >
                    A
                  </motion.span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </span>
            </motion.div>
          );
        })}
        {merged && (
          <div className="flex h-[46px] items-center gap-2 px-4 text-xs text-info">
            <GitMerge className="size-3.5" />
            Two Elias records. One complete contact.
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-4 text-xs">
        <span className="flex items-center gap-1.5 text-ok">
          <CheckCheck className="size-4" />
          {stage === 8 ? "Ready for your next conversation" : "Making every field count"}
        </span>
        <Check className="size-4 text-ok" />
      </div>
      <div className="sheet-caption">A miniature of the clean-up. Fictional contacts.</div>
    </div>
  );
}
