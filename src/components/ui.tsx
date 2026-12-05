import type { ReactNode, SVGProps } from "react";

/*
 * Shared primitives for every screen. Screens compose these instead of
 * re-declaring colours, focus rings or icon paths.
 */

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-green";

/** Primary action: filled green. */
export const btnPrimary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] bg-green px-6 py-3 font-semibold text-surface transition-colors duration-200 hover:bg-green-hover disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;

/** Secondary action: surface with a hairline border that darkens on hover. */
export const btnSecondary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-[12px] border border-ink/15 bg-surface px-5 py-3 font-semibold text-ink transition-colors duration-200 hover:border-ink disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;

/** Destructive-but-calm action: vermilion outline, fills on hover. */
export const btnDanger = `inline-flex min-h-11 items-center justify-center gap-2 rounded-[12px] border border-vermilion bg-surface px-5 py-2 font-semibold text-vermilion transition-colors duration-200 hover:bg-vermilion hover:text-surface ${FOCUS}`;

/** Underlined text link sized as a 44px target. */
export const linkText = `inline-flex min-h-11 items-center px-1 font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink ${FOCUS}`;

/** Standard card surface. */
export const card = "rounded-[12px] border border-ink/15 bg-surface shadow-card";

/* ---------- Icons: one 2px line set ---------- */

type IconName = "shield" | "phone" | "clock" | "document" | "qr" | "mic" | "send" | "chevron";

const ICON_PATHS: Record<IconName, ReactNode> = {
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
  document: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M16 13H8M16 17H8" />
    </>
  ),
  qr: (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="15" y="3" width="6" height="6" rx="1" />
      <rect x="3" y="15" width="6" height="6" rx="1" />
      <path d="M15 15h2v2h-2zM19 19h2v2h-2zM15 21h2M21 15v2" />
    </>
  ),
  mic: (
    <>
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
    </>
  ),
  send: <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" />,
  chevron: <path d="m6 9 6 6 6-6" />,
};

export function Icon({
  name,
  className = "h-5 w-5",
  ...rest
}: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      {...rest}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/** Wordmark with the shield glyph. */
export function Brand({ as = "span" }: { as?: "span" | "p" }) {
  const Tag = as;
  return (
    <Tag className="inline-flex items-center gap-2 font-display text-xl font-bold text-ink">
      <Icon name="shield" className="h-6 w-6 text-green" />
      Bouncer
    </Tag>
  );
}

/** Labelled on/off switch. The text label is always visible, never colour-only. */
export function Switch({
  checked,
  onChange,
  label,
  onText = "On",
  offText = "Off",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Accessible name of the switch. */
  label: string;
  onText?: string;
  offText?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-11 items-center gap-3 rounded-full px-1 ${FOCUS}`}
    >
      <span
        aria-hidden="true"
        className={`font-semibold ${checked ? "text-green" : "text-muted"} text-[0.875rem]`}
      >
        {checked ? onText : offText}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors duration-200 ${checked ? "bg-green" : "bg-muted"}`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-200 ${checked ? "translate-x-[26px]" : "translate-x-[2px]"}`}
        />
      </span>
    </button>
  );
}

/** Small neutral tag with a vermilion dot: how a scam category is marked. */
export function ScamTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-[4px] border border-ink/15 bg-paper px-2 py-1 text-[0.8125rem] font-semibold text-ink">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-vermilion" />
      {children}
    </span>
  );
}

/** Evidence chip: mono value with an ochre dot. */
export function EvidenceChip({ children, animate = false }: { children: ReactNode; animate?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[4px] border border-ink/15 bg-surface px-2 py-1 font-mono text-[0.8125rem] text-ink tabular-nums ${animate ? "anim-stamp" : ""}`}
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ochre" />
      {children}
    </span>
  );
}

/** Masked demo caller number, shown on every call surface. */
export const DEMO_CALLER = "+91 98••• ••210";
