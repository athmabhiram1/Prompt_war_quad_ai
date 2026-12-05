import { Brand, DEMO_CALLER, Icon, btnPrimary, btnSecondary, linkText } from "./ui";

interface Props {
  onAnswer: () => void;
  onType: () => void;
  onDecline: () => void;
}

export function IncomingCall({ onAnswer, onType, onDecline }: Props) {
  return (
    <main className="flex min-h-dvh flex-col bg-paper">
      <header className="hidden h-[72px] items-center justify-between border-b border-ink/15 px-8 md:flex">
        <Brand />
        <span className="inline-flex items-center gap-2 font-semibold text-green">
          <Icon name="shield" className="h-5 w-5" />
          Shield ON
        </span>
      </header>

      <div className="flex flex-1 flex-col items-center px-6 pt-6 md:justify-center md:py-10">
        <p className="inline-flex items-center gap-2 rounded-full bg-green px-4 py-2 text-[0.875rem] font-semibold text-surface md:hidden">
          <Icon name="shield" className="h-4 w-4" />
          Bouncer is answering
        </p>

        <div
          className="flex w-full flex-1 flex-col items-center md:max-w-[540px] md:flex-none md:rounded-[12px] md:border md:border-ink/15 md:bg-surface md:p-12 md:shadow-card"
        >
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center md:flex-none md:py-0">
            <div className="anim-ring flex h-24 w-24 items-center justify-center rounded-full border-2 border-green">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface text-ink shadow-card">
                <Icon name="phone" className="h-7 w-7" />
              </span>
            </div>
            <p className="mt-6 text-muted">Incoming call</p>
            <h1 tabIndex={-1} className="mt-1 font-display text-[1.75rem] font-bold text-ink outline-none">
              Unknown number
            </h1>
            <p className="mt-1 font-mono text-2xl text-ink tabular-nums">{DEMO_CALLER}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-3 py-1.5 text-[0.875rem] font-semibold text-ink">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-vermilion" />
              Bouncer screens every unknown number.
            </p>
            <p className="mt-4 max-w-[34ch] text-muted">
              Rao, 68, will speak to the caller and note down any case ID or payment details.
            </p>
          </div>

          <div className="pb-safe flex w-full flex-col items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={onAnswer}
              className="flex min-h-11 flex-col items-center gap-2 rounded-[12px] p-2"
            >
              <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-green text-surface shadow-raised">
                <Icon name="phone" className="h-8 w-8" />
              </span>
              <span className="font-semibold text-ink">Answer for me</span>
            </button>
            <button type="button" onClick={onType} className={linkText}>
              Type what the scammer said
            </button>
            <button
              type="button"
              onClick={onDecline}
              className="min-h-11 px-3 text-[0.875rem] text-muted underline underline-offset-4"
            >
              Not now
            </button>
            <p className="mt-2 text-[0.8125rem] text-muted">Demo only. No real calls, no real data.</p>
          </div>

          <div className="mt-8 hidden w-full flex-col items-center gap-3 md:flex">
            <button type="button" onClick={onAnswer} className={`${btnPrimary} min-h-[52px] w-full`}>
              <Icon name="phone" />
              Answer for me
            </button>
            <button type="button" onClick={onType} className={`${btnSecondary} w-full`}>
              Type what the scammer said
            </button>
            <button type="button" onClick={onDecline} className={linkText}>
              Not now
            </button>
            <p className="mt-3 text-[0.8125rem] text-muted">Demo only. No real calls, no real data.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
