import { STAGES, STAGE_LABELS, type Stage } from "../lib/types";

interface Props {
  current: Stage | null;
  reached: Stage[];
}

const DANGER_FROM: Record<Stage, boolean> = {
  contact: false,
  authority: false,
  case: false,
  fear: true,
  isolation: true,
  urgency: true,
  extraction: true,
  payment: true,
};

/** Stage stepper. Current step gets aria-current="step". */
export function StageStepper({ current, reached }: Props) {
  const activeIndex = current ? STAGES.indexOf(current) : -1;
  return (
    <section aria-labelledby="stage-heading">
      <h2
        id="stage-heading"
        className="mb-3 text-sm font-bold tracking-[0.18em] text-ink-300 uppercase"
      >
        Scam playbook
      </h2>
      <ol className="flex flex-wrap gap-2" aria-label="Scam stages detected">
        {STAGES.map((stage, i) => {
          const isCurrent = stage === current;
          const isPast = reached.includes(stage) && !isCurrent;
          const isDone = i <= activeIndex;
          return (
            <li key={stage}>
              <span
                aria-current={isCurrent ? "step" : undefined}
                className={[
                  "inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border px-4 py-2 text-[0.95rem] font-bold",
                  isCurrent
                    ? DANGER_FROM[stage]
                      ? "border-alarm-600 bg-alarm-600 text-white"
                      : "border-saffron-500 bg-saffron-500 text-ink-950"
                    : isPast || isDone
                      ? "border-saffron-500/60 bg-saffron-500/10 text-saffron-400"
                      : "border-white/15 bg-white/5 text-ink-300",
                ].join(" ")}
              >
                <span aria-hidden="true" className="text-xs font-black">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {STAGE_LABELS[stage]}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
