import { DEMO_SCRIPTS } from "../lib/demoScripts";
import { HeroCall } from "./HeroCall";
import { Brand, btnPrimary, card, Icon, linkText, ScamTag, Switch } from "./ui";

const STATS = [
  { value: "22,151", label: "digital-arrest complaints in 2026" },
  { value: "₹850 crore", label: "lost to digital-arrest scams in 2026" },
  { value: "~7 min", label: "of a scammer's time wasted per call in one AI-granny experiment" },
] as const;

const STEPS = [
  { title: "Answer", icon: "phone", text: "Rao picks up unknown numbers politely. Known contacts still ring through to you." },
  { title: "Waste", icon: "clock", text: "He asks the caller to repeat, spell and slow down. The timer keeps climbing." },
  { title: "Extract", icon: "shield", text: "Every case ID, UPI handle, amount and callback number is logged as evidence." },
  { title: "File", icon: "document", text: "A complaint packet with transcript, suspect table and legal sections is drafted for you." },
] as const;

const LIMITS = [
  {
    title: "No real FIR is filed",
    text: "The receipt is a labelled demo. The evidence packet is real and ready to paste into the official portal.",
  },
  {
    title: "No voice-clone verdicts",
    text: "Bouncer does not guess whether a voice is synthetic. Rao asks for the family safe word.",
  },
  {
    title: "No promise of safety",
    text: "We say “This matches a known scam pattern.” We never say a call is harmless.",
  },
] as const;

const SECTION = "mx-auto w-full max-w-[1200px] px-5 md:px-8";

export function Landing({
  shieldOn,
  onToggleShield,
  onAnswer,
}: {
  shieldOn: boolean;
  onToggleShield: (next: boolean) => void;
  onAnswer: (scriptId: string) => void;
}) {
  return (
    <div className="min-h-screen bg-paper pb-[88px] text-ink md:pb-0">
      <a
        href="#demo-calls"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[12px] focus:bg-surface focus:px-4 focus:py-3 focus:font-semibold focus:shadow-raised"
      >
        Skip to demo calls
      </a>

      <header className="sticky top-0 z-20 border-b border-ink/15 bg-paper">
        <div className={`${SECTION} flex h-14 items-center justify-between md:h-[72px]`}>
          <a href="#top" className="inline-flex min-h-11 items-center">
            <Brand />
          </a>
          <div className="flex items-center gap-4 whitespace-nowrap md:gap-6">
            <span className="hidden sm:block">
              <a href="#how-it-works" className={linkText}>
                How it works
              </a>
            </span>
            <Switch
              checked={shieldOn}
              onChange={onToggleShield}
              label="Call shield"
              onText="Shield ON"
              offText="Shield OFF"
            />
          </div>
        </div>
      </header>

      <main id="top">
        <section className={`${SECTION} grid items-center gap-10 py-10 md:py-16 lg:min-h-[640px] lg:grid-cols-12 lg:gap-8`}>
          <div className="flex flex-col items-start gap-6 lg:col-span-6">
            <h1
              tabIndex={-1}
              className="anim-rise font-display text-[36px] font-bold leading-[1.05] outline-none lg:text-[64px]"
              style={{ animationDelay: "0ms" }}
            >
              Bouncer answers, so your family never has to.
            </h1>
            <p
              className="anim-rise max-w-prose text-[1.125rem] text-muted"
              style={{ animationDelay: "80ms" }}
            >
              Unknown callers get Rao, 68, polite and hard of hearing. While he keeps them talking, Bouncer collects
              their case numbers, UPI IDs and callback numbers, then drafts your complaint.
            </p>
            <div
              className="anim-rise flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center md:gap-6"
              style={{ animationDelay: "160ms" }}
            >
              <a href="#demo-calls" className={`${btnPrimary} min-h-14 w-full md:min-h-12 md:w-auto`}>
                Try a demo call
              </a>
              <a href="#how-it-works" className={`${linkText} justify-center`}>
                How it works
              </a>
            </div>
            <p className="text-[0.875rem] text-muted">Demo only. No real calls, no real data.</p>
          </div>
          <div className="lg:col-span-6">
            <HeroCall />
          </div>
        </section>

        <section className={SECTION} aria-label="Why this matters">
          <dl className="grid divide-y divide-ink/15 border-y border-ink/15 md:grid-cols-3 md:divide-x md:divide-y-0">
            {STATS.map((s) => (
              <div
                key={s.value}
                className="flex items-center justify-between gap-4 py-5 md:flex-col md:items-start md:justify-start md:gap-1 md:px-8 md:py-8 md:first:pl-0 md:last:pr-0"
              >
                <dd className="order-1 shrink-0 font-display text-[1.75rem] font-bold leading-tight md:text-[2.25rem]">
                  {s.value}
                </dd>
                <dt className="order-2 max-w-[60%] text-right text-[0.9375rem] text-muted md:max-w-none md:text-left">
                  {s.label}
                </dt>
              </div>
            ))}
          </dl>
        </section>

        <section id="demo-calls" aria-labelledby="demo-heading" className={`${SECTION} scroll-mt-20 py-14 md:py-20`}>
          <h2 id="demo-heading" className="text-[1.75rem] font-bold md:text-[2.5rem]">
            Try a demo call
          </h2>
          <p className="mt-3 max-w-prose text-muted">
            Pick a scam. Rao answers, keeps the caller busy and logs every clue.
          </p>
          {!shieldOn && (
            <p role="status" className="mt-4 font-semibold text-ink">
              Turn the shield on to try a demo call.
            </p>
          )}
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {DEMO_SCRIPTS.map((script) => (
              <article
                key={script.id}
                className={`${card} flex h-full flex-col items-start gap-3 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-ink focus-within:border-ink`}
              >
                <ScamTag>{`${script.scammerLines.length} lines · ${script.minutes}`}</ScamTag>
                <h3 className="font-display text-[1.25rem] font-bold">{script.title}</h3>
                <p className="flex-1 text-muted">{script.teaser}</p>
                <button
                  type="button"
                  disabled={!shieldOn}
                  onClick={() => onAnswer(script.id)}
                  aria-label={`Answer for me: ${script.title} demo call`}
                  className={`${btnPrimary} mt-2 w-full`}
                >
                  Answer for me
                </button>
              </article>
            ))}
          </div>
          <p className="mt-6 max-w-prose text-[0.875rem] text-muted">
            No microphone needed. Works without an API key. Every call opens with: “This call may be recorded for
            fraud prevention.”
          </p>
        </section>

        <section id="how-it-works" aria-labelledby="how-heading" className={`${SECTION} scroll-mt-20 pb-14 md:pb-20`}>
          <h2 id="how-heading" className="text-[1.75rem] font-bold md:text-[2.5rem]">
            How Bouncer works
          </h2>
          <ol className="relative mt-10 flex flex-col gap-8 md:grid md:grid-cols-4 md:gap-6">
            <span
              aria-hidden="true"
              className="absolute left-[24px] top-6 hidden h-px bg-ink/15 md:block md:left-[12.5%] md:right-[12.5%]"
            />
            <span aria-hidden="true" className="absolute bottom-6 left-6 top-6 w-px bg-ink/15 md:hidden" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
                <span className="relative z-10 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-surface text-green">
                  <span className="font-mono font-bold md:hidden">{i + 1}</span>
                  <Icon name={s.icon} className="hidden h-6 w-6 md:block" />
                </span>
                <div>
                  <h3 className="font-display text-[1.25rem] font-bold">{s.title}</h3>
                  <p className="mt-1 text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="limits-heading" className={`${SECTION} pb-14 md:pb-20`}>
          <div className={`${card} p-6 md:p-8`}>
            <h2 id="limits-heading" className="text-[1.5rem] font-bold md:text-[2rem]">
              What Bouncer does not do
            </h2>
            <ul className="mt-6 grid divide-y divide-ink/15 md:grid-cols-3 md:divide-x md:divide-y-0">
              {LIMITS.map((l) => (
                <li key={l.title} className="py-4 md:px-6 md:py-0 md:first:pl-0 md:last:pr-0">
                  <p className="font-bold">{l.title}</p>
                  <p className="mt-1 text-muted">{l.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/15">
        <div className={`${SECTION} flex flex-col gap-2 py-8 md:flex-row md:items-center md:justify-between`}>
          <p className="text-[0.875rem] text-muted">Demo prototype. Not an official government service.</p>
          <p className="hidden font-display text-[1.125rem] font-bold md:block">
            Detection is a warning. Bouncer is a shield.
          </p>
        </div>
      </footer>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/15 bg-paper px-5 pt-3 md:hidden">
        <a href="#demo-calls" className={`${btnPrimary} w-full`}>
          Try a demo call
        </a>
      </div>
    </div>
  );
}
