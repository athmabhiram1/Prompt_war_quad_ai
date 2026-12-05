import { useEffect, useRef } from "react";
import { STAGES, STAGE_LABELS } from "../lib/types";
import type { Stage } from "../lib/types";
import { card } from "./ui";

interface Props {
  current: Stage | null;
  reached: Stage[];
  variant?: "bar" | "strip";
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function StageStepper({ current, reached, variant = "bar" }: Props) {
  const currentIndex = current ? STAGES.indexOf(current) : -1;
  const activeRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (variant !== "strip") return;
    activeRef.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [current, variant]);

  if (variant === "strip") {
    return (
      <nav aria-label="Scam stage" className="border-b border-ink/15 bg-paper">
        <div tabIndex={0} role="region" aria-label="Scam stages, scrollable" className="scroll-thin overflow-x-auto">
          <ol className="flex gap-2 px-4 py-3">
          {STAGES.map((stage, i) => {
            const isCurrent = stage === current;
            const isReached = reached.includes(stage) || i < currentIndex;
            const cls = isCurrent
              ? "bg-vermilion text-surface font-semibold"
              : isReached
                ? "bg-vermilion/15 text-ink border border-vermilion/40"
                : "border border-ink/15 text-muted";
            return (
              <li
                key={stage}
                ref={isCurrent ? activeRef : undefined}
                aria-current={isCurrent ? "step" : undefined}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[0.875rem] whitespace-nowrap ${cls}`}
              >
                {i + 1}. {STAGE_LABELS[stage]}
              </li>
            );
          })}
        </ol>
        </div>
      </nav>
    );
  }

  return (
    <section aria-labelledby="stage-heading" className={`${card} p-6`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="stage-heading" className="font-display text-xl font-bold text-ink">
          Scam stage
        </h2>
        {current ? (
          <p className="font-semibold text-vermilion">
            Stage {currentIndex + 1} of {STAGES.length}: {STAGE_LABELS[current]}
          </p>
        ) : (
          <p className="text-muted">Listening…</p>
        )}
      </div>
      <ol className="mt-4 grid grid-cols-8 gap-2">
        {STAGES.map((stage, i) => {
          const isCurrent = stage === current;
          const isReached = reached.includes(stage) || i < currentIndex;
          const bar = isCurrent ? "bg-vermilion" : isReached ? "bg-vermilion/40" : "bg-ink/15";
          const label = isCurrent ? "font-semibold text-vermilion" : isReached ? "text-ink" : "text-muted";
          return (
            <li key={stage} aria-current={isCurrent ? "step" : undefined} className="flex flex-col gap-2">
              <span aria-hidden="true" className={`h-2 rounded-full ${bar}`} />
              <span className={`text-[0.75rem] leading-tight ${label}`}>{STAGE_LABELS[stage]}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
