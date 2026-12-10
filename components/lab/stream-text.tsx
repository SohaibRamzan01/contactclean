"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

export function StreamText({ text, running = false }: { text: string; running?: boolean }) {
  const reduced = useReducedMotion();
  const words = text.match(/\S+\s*/g) ?? [];

  const [progress, setProgress] = useState({
    text,
    count: 0,
  });

  const count = progress.text === text ? progress.count : 0;

  useEffect(() => {
    if (reduced) return;

    const start = performance.now();

    const interval = setInterval(() => {
      const next = Math.floor((performance.now() - start) / 30);

      setProgress({
        text,
        count: next,
      });

      if (next >= words.length) clearInterval(interval);
    }, 30);

    return () => clearInterval(interval);
  }, [text, reduced, words.length]);

  const visible = reduced ? text : words.slice(0, count).join("");

  return (
    <span>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {visible}
        {(running || (!reduced && count < words.length)) && (
          <span className="ml-1 inline-block h-[1em] w-0.5 translate-y-0.5 bg-brand motion-safe:animate-[lab-caret_var(--dur-3)_var(--ease-out)_infinite_alternate]" />
        )}
      </span>
    </span>
  );
}
