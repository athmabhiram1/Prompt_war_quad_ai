import { useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  complaintSummary,
  isMobileDevice,
  officialLinks,
  routingText,
  useCopyToast,
  useIsDesktop,
} from "../lib/actions";
import type { Complaint, FileAck } from "../lib/types";
import { Brand, Icon, btnPrimary, btnSecondary, card } from "./ui";

interface Props {
  packet: Complaint;
  ack: FileAck;
  onRestart: () => void;
}

const TIMELINE = [
  { title: "Filed", note: "Packet created" },
  { title: "Under review", note: "Queued for the desk" },
  { title: "Bank notified", note: "UPI flagged" },
  { title: "Officer assigned", note: "Pending NCRP" },
] as const;

const CURRENT = 1;

type StepState = "done" | "current" | "pending";

function stepState(i: number): StepState {
  if (i < CURRENT) return "done";
  return i === CURRENT ? "current" : "pending";
}

const STATE_LABEL: Record<StepState, string> = {
  done: "Done",
  current: "In progress",
  pending: "Pending",
};

function Timeline({ desktop }: { desktop: boolean }) {
  if (desktop) {
    return (
      <ol aria-label="Complaint status timeline" className="grid grid-cols-4 gap-3">
        {TIMELINE.map((step, i) => {
          const state = stepState(i);
          const border =
            state === "done" ? "border-green" : state === "current" ? "border-ink" : "border-ink/15";
          return (
            <li
              key={step.title}
              aria-current={state === "current" ? "step" : undefined}
              className={`rounded-[8px] border bg-paper p-4 ${border} ${state === "pending" ? "text-muted" : "text-ink"}`}
            >
              <p className="font-semibold">{step.title}</p>
              <p className="mt-1 text-[0.875rem] text-muted">{step.note}</p>
              <p
                className={`mt-2 text-[0.8125rem] font-semibold ${state === "done" ? "text-green" : "text-muted"}`}
              >
                {STATE_LABEL[state]}
              </p>
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <ol aria-label="Complaint status timeline" className="relative ml-2 border-l border-ink/15">
      {TIMELINE.map((step, i) => {
        const state = stepState(i);
        const dot =
          state === "done" ? "bg-green" : state === "current" ? "bg-ink" : "bg-ink/20";
        return (
          <li
            key={step.title}
            aria-current={state === "current" ? "step" : undefined}
            className="relative pb-5 pl-6 last:pb-0"
          >
            <span
              aria-hidden="true"
              className={`absolute top-1.5 -left-[7px] h-3.5 w-3.5 rounded-full ${dot}`}
            />
            <p className={`font-semibold ${state === "pending" ? "text-muted" : "text-ink"}`}>
              {step.title}
              <span className="ml-2 text-[0.8125rem] font-normal text-muted">
                {STATE_LABEL[state]}
              </span>
            </p>
            <p className="text-[0.875rem] text-muted">{step.note}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function Receipt({ packet, ack, onRestart }: Props) {
  const desktop = useIsDesktop();
  const toast = useCopyToast();
  const links = useMemo(() => officialLinks(packet), [packet]);
  const lostMoney = packet.lostMoney ?? false;

  const packetJson = useMemo(
    () =>
      JSON.stringify({
        id: packet.id,
        ack: ack.ack,
        archetype: packet.archetype,
        stages: packet.stages,
        suspect: packet.suspect,
        entities: packet.entities,
        createdAt: packet.createdAt,
      }),
    [packet, ack],
  );

  const summary = useMemo(() => complaintSummary(packet), [packet]);

  const hint = <span className="sr-only"> (opens in a new tab)</span>;
  const external = { target: "_blank", rel: "noopener noreferrer" } as const;

  const chakshuLink = (
    <a key="chakshu" href={links.chakshu} className={`${btnSecondary} w-full`} {...external}>
      Report to Chakshu{hint}
    </a>
  );
  const portalLink = (
    <a key="portal" href={links.portal} className={`${btnSecondary} w-full`} {...external}>
      File on cybercrime.gov.in{hint}
    </a>
  );
  const routed = lostMoney ? [portalLink, chakshuLink] : [chakshuLink, portalLink];

  const qrSize = desktop ? 120 : 160;
  const qrBox = (
    <div className="rounded-[8px] border border-ink/15 bg-paper p-3 text-center">
      <QRCodeSVG
        value={packetJson}
        size={qrSize}
        bgColor="#FFFDF8"
        fgColor="#14181F"
        role="img"
        aria-label={`QR code with the compact packet for complaint ${packet.id}`}
        className="mx-auto"
      />
      <p className="mt-2 font-mono text-[0.75rem] text-muted tabular-nums">{ack.ack}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="no-print sticky top-0 z-20 border-b border-ink/15 bg-paper">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-5 lg:h-[72px] lg:px-6">
          <Brand />
          <span className="font-semibold text-green">Demo receipt ready</span>
        </div>
      </header>

      <main className="mx-auto max-w-[720px] px-5 py-6 lg:py-10">
        <article className={`${card} print-sheet anim-rise p-6 lg:p-12`}>
          <header className="border-b border-ink/15 pb-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="inline-flex items-center gap-2 text-[0.8125rem] font-semibold tracking-wide text-green uppercase">
                  <Icon name="shield" className="h-4 w-4" />
                  Demo acknowledgement
                </p>
                <h1
                  tabIndex={-1}
                  className="mt-2 font-display text-[28px] leading-tight font-bold outline-none lg:text-[36px]"
                >
                  Cyber Crime Complaint — Acknowledgement
                </h1>
                <p className="mt-4 text-muted">Acknowledgement number</p>
                <p role="status" className="font-mono text-[24px] font-semibold tabular-nums">
                  {ack.ack}
                </p>
                <p className="mt-2 text-muted">
                  Expected response in {ack.eta}. Keep this number for 1930 and the portal.
                </p>
              </div>
              <div className="self-center lg:self-start">{qrBox}</div>
            </div>
          </header>

          <section className="mt-6" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="font-display text-xl font-bold">
              Status timeline
            </h2>
            <div className="mt-4">
              <Timeline desktop={desktop} />
            </div>
          </section>

          <p className="mt-6 rounded-[8px] border border-ink/15 bg-paper p-4">
            {routingText(lostMoney, true)}
          </p>

          <section className="no-print mt-6" aria-labelledby="actions-heading">
            <h2 id="actions-heading" className="font-display text-xl font-bold">
              Next steps
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              <a
                href={links.tel}
                className={`${btnPrimary} w-full`}
                onClick={(e) => {
                  if (!isMobileDevice()) {
                    e.preventDefault();
                    void toast.copy("1930", "Number 1930 copied. Dial it from your phone.");
                  }
                }}
              >
                <Icon name="phone" />
                Call 1930
              </a>
              {routed}
              <a href={links.whatsapp} className={`${btnSecondary} w-full`} {...external}>
                Alert family on WhatsApp{hint}
              </a>
              <button
                type="button"
                className={`${btnSecondary} w-full`}
                onClick={() =>
                  void toast.copy(summary, "Summary copied. Paste it into the portal or Chakshu form.")
                }
              >
                Copy complaint summary
              </button>
              <button
                type="button"
                className={`${btnSecondary} w-full`}
                onClick={() => window.print()}
              >
                <Icon name="document" />
                Download packet
              </button>
            </div>
            <p role="status" className="mt-3 min-h-6 font-semibold text-green">
              {toast.message}
            </p>
          </section>

          <footer className="mt-6 border-t border-ink/15 pt-4">
            <p className="text-[0.875rem] text-muted">
              Demo prototype — not an official government document. In production this hands off
              to the NCRP/Chakshu portal. No real FIR was filed and no real data was used.
            </p>
          </footer>
        </article>

        <div className="no-print mt-6 flex justify-center">
          <button type="button" onClick={onRestart} className={btnSecondary}>
            Shield the next call
          </button>
        </div>
      </main>
    </div>
  );
}
