import { ARCHETYPE_LABELS } from "../lib/types";
import type { AgentResult } from "../lib/types";
import { ScamTag, card } from "./ui";

interface Props {
  result: AgentResult | null;
  compact?: boolean;
}

export function PredictionCard({ result, compact = false }: Props) {
  const known = result !== null && result.archetype !== "unknown";
  return (
    <section aria-labelledby="prediction-heading" className={`${card} ${compact ? "p-4" : "p-6"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="prediction-heading" className="font-display text-xl font-bold text-ink">
          What they will try next
        </h2>
        {known && <ScamTag>This matches a known scam pattern</ScamTag>}
      </div>
      <div role="status" aria-live="polite" className="mt-3">
        {result ? (
          <>
            <p className="text-[1.125rem] leading-snug text-ink">{result.prediction}</p>
            <p className="mt-2 text-[0.875rem] text-muted">
              Pattern: {ARCHETYPE_LABELS[result.archetype]} · {Math.round(result.confidence * 100)}% match ·{" "}
              {result.source === "gemini" ? "live model" : "offline shield"}
            </p>
          </>
        ) : (
          <p className="text-[1.125rem] text-muted">Listening to the caller…</p>
        )}
        {result && !known && (
          <p className="mt-1 text-[0.875rem] text-muted">No known pattern yet. Still be careful.</p>
        )}
      </div>
    </section>
  );
}
