import { useEffect, useState } from "react";
import { btnSecondary, DEMO_CALLER, EvidenceChip, Icon } from "./ui";

const STEP_MS = 2300;
const LAST_STEP = 5;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

const STEP_LABELS = [
  "Incoming call",
  "Bouncer answering",
  "Rao keeps them talking",
  "Evidence logged",
  "Time wasted",
  "Complaint ready",
] as const;

const TIMERS = ["00:04", "00:18", "02:15", "04:50", "06:42", "06:42"] as const;

const WAVE_BARS = Array.from({ length: 12 }, (_, i) => i);
const RECEIPT_STEPS = ["Filed", "Under review", "Bank notified", "Officer assigned"] as const;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED_QUERY).matches;
}

export function HeroCall() {
  const reduced = prefersReducedMotion();
  const [step, setStep] = useState(reduced ? LAST_STEP : 0);
  const [paused, setPaused] = useState(reduced);

  useEffect(() => {
    const mq = window.matchMedia(REDUCED_QUERY);
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setPaused(true);
        setStep(LAST_STEP);
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setStep((s) => (s >= LAST_STEP ? 0 : s + 1));
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  const emphasised = step === 4;

  return (
    <div className="mx-auto w-full max-w-[440px] lg:ml-auto lg:mr-0">
      <div
        role="img"
        aria-label="Animated example: Bouncer answers an unknown caller, Rao keeps them talking, evidence is logged and a complaint is drafted."
        className={`min-h-[440px] rounded-[20px] bg-night p-5 text-on-night shadow-raised md:p-6 ${paused ? "is-paused" : ""}`}
      >
        <div aria-hidden="true" className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative inline-flex h-3 w-3 shrink-0">
                <span className="anim-ring absolute inset-0 rounded-full bg-green" />
                <span className="relative h-3 w-3 rounded-full bg-green" />
              </span>
              <span className="text-[0.9375rem] font-semibold">{STEP_LABELS[step]}</span>
            </div>
            <div className="shrink-0 whitespace-nowrap text-right">
              <div className="text-[0.75rem] text-on-night/80">Time wasted</div>
              <div
                className={`font-mono tabular-nums transition-all duration-200 ${
                  emphasised
                    ? "text-[1.75rem] font-bold underline decoration-ochre decoration-2 underline-offset-4"
                    : "text-[1.125rem]"
                }`}
              >
                {TIMERS[step]}
              </div>
            </div>
          </div>

          {step === 0 && (
            <div key="s0" className="anim-rise flex items-center gap-4 rounded-[12px] bg-surface p-4 text-ink">
              <span className="relative inline-flex h-12 w-12 shrink-0">
                <span className="anim-ring absolute inset-0 rounded-full bg-green/30" />
                <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-full bg-green text-surface">
                  <Icon name="phone" />
                </span>
              </span>
              <div>
                <p className="text-[0.875rem] text-muted">Unknown number</p>
                <p className="font-mono text-[1.0625rem] font-semibold tabular-nums">{DEMO_CALLER}</p>
              </div>
            </div>
          )}

          {step >= 1 && step <= 4 && (
            <div key="s1" className="anim-rise flex flex-col gap-3">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-green px-3 py-1 text-[0.875rem] font-semibold text-surface">
                <Icon name="shield" className="h-4 w-4" />
                Bouncer answering
              </span>
              <div className="flex items-center gap-3">
                <div className="flex h-8 items-center gap-1">
                  {WAVE_BARS.map((i) => (
                    <span
                      key={i}
                      className="anim-wave h-8 w-1 rounded-full bg-green"
                      style={{ animationDelay: `${i * 70}ms` }}
                    />
                  ))}
                </div>
                <span className="text-[0.875rem]">Rao is speaking…</span>
              </div>
            </div>
          )}

          {step >= 2 && step <= 4 && (
            <div key="s2" className="anim-rise flex flex-col gap-2">
              <div className="rounded-[12px] bg-surface p-3">
                <p className="text-[0.75rem] font-semibold text-muted">Caller</p>
                <p className="text-[0.9375rem] font-semibold text-vermilion">“You are under digital arrest.”</p>
              </div>
              <div className="rounded-[12px] bg-surface p-3">
                <p className="text-[0.75rem] font-semibold text-muted">Rao</p>
                <p className="text-[0.9375rem] text-ink">Arre, can you spell the case number? I am writing it down.</p>
              </div>
            </div>
          )}

          {step >= 3 && step <= 4 && (
            <div className="flex flex-wrap gap-2">
              {["CASE CBI/2026/8842", "UPI cbi.safe@ybl", "₹2,00,000"].map((text, i) => (
                <span key={text} className="anim-stamp" style={{ animationDelay: `${i * 150}ms` }}>
                  <EvidenceChip animate>{text}</EvidenceChip>
                </span>
              ))}
            </div>
          )}

          {step === 5 && (
            <div key="s5" className="anim-stamp flex flex-col gap-3 rounded-[12px] bg-surface p-4 text-ink">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-2 text-[1rem] font-bold text-green">
                    <Icon name="document" className="h-5 w-5" />
                    Complaint ready
                  </p>
                  <p className="mt-1 font-mono text-[0.9375rem] tabular-nums">NCRP-2026-88421</p>
                </div>
                <Icon name="qr" className="h-12 w-12 text-ink" />
              </div>
              <p className="text-[0.8125rem] text-muted">{RECEIPT_STEPS.join(" · ")}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex justify-center lg:justify-start">
        <button
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
          className={`${btnSecondary} !min-h-11 !py-2 text-[0.875rem]`}
        >
          {paused ? "Resume animation" : "Pause animation"}
        </button>
      </div>
    </div>
  );
}
