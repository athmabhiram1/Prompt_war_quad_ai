import { DEMO_SCRIPTS } from "../lib/demoScripts";

interface Props {
  shieldOn: boolean;
  onToggleShield: () => void;
  onAnswer: (scriptId: string) => void;
}

const CARD_STYLES = [
  "border-alarm-600/50 bg-alarm-600/10",
  "border-saffron-600/60 bg-saffron-500/10",
  "border-leaf-600/50 bg-leaf-600/10",
  "border-ink-950 bg-cream-200",
];

function ShieldMark({ on, interactive }: { on: boolean; interactive?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={[
        "relative inline-flex h-24 w-24 items-center justify-center rounded-[2rem] transition-colors",
        on ? "bg-ink-950" : "bg-ink-800",
      ].join(" ")}
    >
      <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" role="presentation">
        <path
          d="M32 4 56 12v16c0 14-10.5 24.5-24 32C18.5 52.5 8 42 8 28V12L32 4Z"
          fill={on ? "#f5910a" : "#2a3548"}
          stroke={on ? "#0a0f1c" : "#5b6b82"}
          strokeWidth="2.5"
        />
        <path
          d="M22 31.5 29 38.5 43 24"
          stroke={on ? "#0a0f1c" : "#5b6b82"}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={[
          "absolute -right-2 -bottom-2 h-7 w-7 rounded-full border-4 border-cream-100",
          on ? "bg-leaf-600" : "bg-ink-500",
          interactive ? "" : "live-dot",
        ].join(" ")}
      />
    </span>
  );
}

export function Landing({ shieldOn, onToggleShield, onAnswer }: Props) {
  return (
    <div className="min-h-screen bg-cream-100 text-ink-950">
      <a
        href="#demo-calls"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-ink-950 focus:px-4 focus:py-3 focus:font-bold focus:text-white"
      >
        Skip to demo calls
      </a>

      {/* Top bar */}
      <header className="border-b-2 border-ink-950/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <p className="flex items-center gap-3 font-display text-2xl font-black tracking-tight">
            <ShieldMark on={shieldOn} />
            Bouncer
          </p>
          <button
            type="button"
            onClick={onToggleShield}
            aria-pressed={shieldOn}
            aria-label={shieldOn ? "Turn the call shield off" : "Turn the call shield on"}
            className="min-h-[3rem] rounded-full border-2 border-ink-950 bg-cream-50 px-6 py-2 text-lg font-black shadow-[4px_4px_0_#0a0f1c] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#0a0f1c]"
          >
            Shield {shieldOn ? "ON" : "OFF"}
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section aria-labelledby="hero-heading" className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16">
          <p className="inline-block rounded-full border-2 border-ink-950 bg-saffron-400 px-4 py-1 text-sm font-black tracking-widest uppercase">
            Fraud shield · live demo
          </p>
          <h1
            id="hero-heading"
            className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] font-black tracking-tight sm:text-6xl"
          >
            Bouncer answers, so your mother never has to.
          </h1>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed">
            Unknown callers get <strong>Rao, 68</strong> — polite, hard of hearing, and very
            good at keeping scammers talking. While they talk, Bouncer extracts their case
            numbers, UPI IDs and callback numbers, then drafts the complaint for you.
          </p>
          <dl className="mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["22,151", "digital-arrest complaints in 2026"],
              ["₹850 cr", "lost to digital arrest in 2026"],
              ["7 min", "average scammer time wasted per call"],
            ].map(([stat, label]) => (
              <div key={label} className="rounded-2xl border-2 border-ink-950 bg-cream-50 p-4 shadow-[4px_4px_0_#0a0f1c]">
                <dt className="order-2 mt-1 text-[0.95rem] leading-snug font-medium">{label}</dt>
                <dd className="order-1 font-display text-4xl font-black text-alarm-600">{stat}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Demo calls */}
        <section
          id="demo-calls"
          aria-labelledby="demo-heading"
          className="border-y-2 border-ink-950 bg-ink-950 py-12 text-white"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="demo-heading" className="font-display text-4xl font-black">
              Try a demo call
            </h2>
            <p className="mt-2 max-w-2xl text-lg text-ink-300">
              Pick a scam. Bouncer answers, wastes the caller's time, and builds the evidence
              file. Every run works with no microphone and no API key.
            </p>
            <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {DEMO_SCRIPTS.map((script, i) => (
                <li key={script.id}>
                  <article
                    className={[
                      "flex h-full flex-col rounded-2xl border-2 p-6 text-ink-950",
                      CARD_STYLES[i % CARD_STYLES.length],
                    ].join(" ")}
                  >
                    <p className="text-sm font-black tracking-widest uppercase opacity-70">
                      {script.minutes} · {script.scammerLines.length} scammer lines
                    </p>
                    <h3 className="mt-1 font-display text-3xl font-black">{script.title}</h3>
                    <p className="mt-2 flex-1 text-lg leading-snug">{script.teaser}</p>
                    <button
                      type="button"
                      onClick={() => onAnswer(script.id)}
                      className="mt-5 min-h-[3.25rem] rounded-xl bg-ink-950 px-6 py-3 text-lg font-black text-white transition hover:bg-ink-800"
                    >
                      Answer for me
                    </button>
                  </article>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.95rem] text-ink-300">
              Demo only. No real calls, no real data. Recording disclosure plays on every call:
              “This call may be recorded for fraud prevention.”
            </p>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 id="how-heading" className="font-display text-4xl font-black">
            How Bouncer works
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["1 · Answer", "Unknown numbers ring Rao, never you. Known contacts ring through."],
              ["2 · Waste", "Rao keeps asking them to repeat, spell and slow down. The timer climbs."],
              ["3 · Extract", "Case IDs, officer names, UPI IDs, accounts and callbacks land as evidence."],
              ["4 · File", "One tap drafts the complaint packet with transcript, suspect table and legal sections."],
            ].map(([title, body]) => (
              <li key={title} className="rounded-2xl border-2 border-ink-950 bg-cream-50 p-5 shadow-[4px_4px_0_#0a0f1c]">
                <h3 className="font-display text-2xl font-black">{title}</h3>
                <p className="mt-2 leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 rounded-2xl border-2 border-dashed border-ink-950/40 p-6">
            <h3 className="text-xl font-black">What Bouncer does not do</h3>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-lg">
              <li>No real FIR is filed — the receipt is a labelled demo; the packet drafts the real filing.</li>
              <li>No voice-clone verdicts — for a “family emergency” call, Rao asks for the family safe word.</li>
              <li>No promises of safety — we say “matches a known scam pattern”, never “100% safe”.</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-ink-950/10 py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-lg font-bold">
            Detection is a warning. Bouncer is a shield.
          </p>
          <p className="mt-1">
            Every minute a scammer spends with Bouncer is a minute they don't spend on your
            mother. Demo prototype — not an official government document.
          </p>
        </div>
      </footer>
    </div>
  );
}
