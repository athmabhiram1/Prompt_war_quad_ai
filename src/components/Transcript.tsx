import type { Turn } from "../lib/types";

interface Props {
  transcript: Turn[];
  thinking: boolean;
}

/** Live transcript. aria-live polite so screen readers announce new turns. */
export function Transcript({ transcript, thinking }: Props) {
  return (
    <section aria-labelledby="transcript-heading" className="flex min-h-0 flex-1 flex-col">
      <h2
        id="transcript-heading"
        className="mb-3 text-sm font-bold tracking-[0.18em] text-ink-300 uppercase"
      >
        Live transcript
      </h2>
      <div
        aria-live="polite"
        aria-atomic="false"
        className="transcript-scroll min-h-[16rem] flex-1 space-y-4 overflow-y-auto rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5"
      >
        {transcript.length === 0 && (
          <p className="text-ink-300">Waiting for the caller…</p>
        )}
        {transcript.map((turn, i) => (
          <div key={`${turn.at}-${i}`} className="rise">
            {turn.speaker === "scammer" ? (
              <figure className="max-w-[92%] rounded-xl rounded-tl-sm border-l-4 border-saffron-500 bg-white/5 p-4">
                <figcaption className="mb-1 text-xs font-bold tracking-widest text-saffron-400 uppercase">
                  Caller
                </figcaption>
                <blockquote className="text-[1.05rem] leading-relaxed text-white">
                  “{turn.text}”
                </blockquote>
              </figure>
            ) : (
              <div className="ml-auto max-w-[92%] rounded-xl rounded-tr-sm bg-saffron-500 p-4 text-ink-950">
                <p className="mb-1 text-xs font-bold tracking-widest uppercase opacity-70">
                  Rao · Bouncer
                </p>
                <p className="text-[1.05rem] leading-relaxed font-medium">{turn.text}</p>
              </div>
            )}
          </div>
        ))}
        {thinking && (
          <p className="thinking-dots flex items-center gap-2 text-ink-300" role="presentation">
            <span aria-hidden="true">Rao is thinking</span>
            <span aria-hidden="true">.</span>
            <span aria-hidden="true">.</span>
            <span aria-hidden="true">.</span>
            <span className="sr-only">Rao is thinking…</span>
          </p>
        )}
      </div>
    </section>
  );
}
