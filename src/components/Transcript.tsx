import type { Turn } from "../lib/types";

interface Props {
  transcript: Turn[];
  thinking: boolean;
}

export function Transcript({ transcript, thinking }: Props) {
  return (
    <div aria-live="polite" aria-relevant="additions" className="flex flex-col gap-3">
      {transcript.length === 0 && !thinking ? (
        <p className="py-6 text-center text-muted">Waiting for the caller…</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {transcript.map((turn, i) => {
            const caller = turn.speaker === "scammer";
            return (
              <li
                key={`${turn.at}-${i}`}
                className={`flex flex-col gap-1 ${caller ? "items-start" : "items-end"}`}
              >
                <span
                  className={`text-[0.8125rem] font-semibold ${caller ? "text-ember" : "text-green"}`}
                >
                  {caller ? "Caller" : "Rao"}
                </span>
                <p
                  className={`max-w-[92%] rounded-[12px] border border-ink/15 px-4 py-3 text-[1.0625rem] leading-snug ${
                    caller ? "bg-paper text-ember" : "bg-surface text-ink"
                  }`}
                >
                  {caller ? `“${turn.text}”` : turn.text}
                </p>
              </li>
            );
          })}
        </ol>
      )}
      {thinking && (
        <div className="flex items-center gap-2 text-muted" role="presentation">
          <span aria-hidden="true" className="anim-thinking inline-flex gap-1">
            <span className="h-2 w-2 rounded-full bg-green" />
            <span className="h-2 w-2 rounded-full bg-green" />
            <span className="h-2 w-2 rounded-full bg-green" />
          </span>
          <span className="text-[0.9375rem]">Rao is thinking</span>
          <span className="sr-only">Rao is thinking of a reply.</span>
        </div>
      )}
    </div>
  );
}
