import { ARCHETYPE_LABELS, type AgentResult } from "../lib/types";

interface Props {
  result: AgentResult | null;
}

/** role=status so the prediction is announced without moving focus. */
export function PredictionCard({ result }: Props) {
  const confidence = result ? Math.round(result.confidence * 100) : 0;
  return (
    <section
      aria-labelledby="prediction-heading"
      className="rounded-2xl border border-saffron-500/40 bg-saffron-500/10 p-5"
    >
      <h2
        id="prediction-heading"
        className="mb-2 text-sm font-bold tracking-[0.18em] text-saffron-400 uppercase"
      >
        Bouncer reads the play
      </h2>
      <div role="status" aria-live="polite" className="space-y-2">
        {result ? (
          <>
            <p className="text-lg leading-snug font-bold text-white">
              {result.prediction}
            </p>
            <p className="text-[0.95rem] text-ink-300">
              This matches a known scam pattern:{" "}
              <strong className="text-white">{ARCHETYPE_LABELS[result.archetype]}</strong>{" "}
              · confidence {confidence}% ·{" "}
              {result.source === "gemini" ? "live model" : "offline shield"}
            </p>
          </>
        ) : (
          <>
            <p className="text-lg font-bold text-white">Listening to the caller…</p>
            <p className="text-[0.95rem] text-ink-300">
              No known pattern yet — still be careful. Bouncer keeps listening.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
