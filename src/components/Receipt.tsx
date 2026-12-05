import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { FileAck } from "../lib/api";
import { familyAlertText } from "../lib/complaint";
import type { Complaint } from "../lib/types";

interface Props {
  packet: Complaint;
  ack: FileAck;
  onRestart: () => void;
}

const CHAKSHU_URL = "https://sancharsaathi.gov.in/sfc";
const CYBERPORTAL_URL = "https://cybercrime.gov.in";

const TIMELINE = ["Filed", "Under review", "Bank notified", "Officer assigned"] as const;

export function Receipt({ packet, ack, onRestart }: Props) {
  const [copied, setCopied] = useState<string | null>(null);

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

  async function copyText(text: string, which: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      window.setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  }

  const familyText = useMemo(() => familyAlertText(packet), [packet]);
  const waLink = `https://wa.me/?text=${encodeURIComponent(familyText)}`;
  const summary = `Bouncer draft ${packet.id}. Caller claimed: ${packet.suspect.claimedAgency ?? "unknown agency"}${packet.suspect.upi ? `, UPI ${packet.suspect.upi}` : ""}${packet.suspect.callback ? `, callback ${packet.suspect.callback}` : ""}. No money sent.`;

  return (
    <div className="min-h-screen bg-cream-100 text-ink-950">
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <p className="text-sm font-black tracking-widest text-leaf-700 uppercase">
          Filed · demo acknowledgement
        </p>
        <h1 className="mt-2 font-display text-4xl font-black sm:text-5xl">
          Cyber Crime Complaint — Acknowledgement
        </h1>

        <div className="print-area mt-8 rounded-3xl border-2 border-ink-950 bg-cream-50 p-6 shadow-[6px_6px_0_#0a0f1c] sm:p-8">
          <p className="text-sm font-bold tracking-widest uppercase opacity-60">
            Acknowledgement number
          </p>
          <p className="mt-1 font-mono text-4xl font-black tracking-tight sm:text-5xl" role="status">
            {ack.ack}
          </p>
          <p className="mt-2 text-lg">
            Expected response in <strong>{ack.eta}</strong>. Keep this number for 1930 and the
            portal.
          </p>

          {/* Timeline */}
          <ol aria-label="Complaint status timeline" className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TIMELINE.map((step, i) => (
              <li
                key={step}
                aria-current={i === 1 ? "step" : undefined}
                className={[
                  "rounded-xl border-2 p-3 text-center font-bold",
                  i <= 1
                    ? "border-leaf-600 bg-leaf-600/10 text-leaf-700"
                    : "border-ink-950/15 text-ink-950/40",
                ].join(" ")}
              >
                <span aria-hidden="true" className="block text-xl">
                  {i <= 1 ? "✓" : `${i + 1}`}
                </span>
                {step}
              </li>
            ))}
          </ol>

          {/* QR */}
          <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-ink-950/15 p-5 sm:flex-row sm:items-center">
            <QRCodeSVG
              value={packetJson}
              size={160}
              role="img"
              aria-label={`QR code linking to complaint packet ${packet.id}`}
            />
            <div>
              <h2 className="text-xl font-black">Evidence QR</h2>
              <p>
                Scan to open this packet's JSON — reference, pattern, suspect table and
                evidence. Print this page or save it as a PDF for the station visit.
              </p>
            </div>
          </div>

          {/* Real actions */}
          <h2 className="mt-8 text-xl font-black">Next steps — the official channels</h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <li>
              <a
                href="tel:1930"
                onClick={(e) => {
                  if (!/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
                    e.preventDefault();
                    void copyText("1930", "helpline");
                  }
                }}
                className="flex min-h-[3.5rem] items-center justify-center rounded-xl bg-alarm-600 px-6 py-3 text-center text-lg font-black text-white transition hover:bg-alarm-700"
              >
                Call 1930 — cyber helpline
              </a>
              {copied === "helpline" && (
                <p role="status" className="mt-1 text-sm font-bold text-leaf-700">
                  Number 1930 copied — dial it from your phone.
                </p>
              )}
            </li>
            <li>
              <a
                href={CYBERPORTAL_URL}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[3.5rem] items-center justify-center rounded-xl bg-ink-950 px-6 py-3 text-center text-lg font-black text-white transition hover:bg-ink-800"
              >
                File on cybercrime.gov.in
              </a>
            </li>
            <li>
              <a
                href={CHAKSHU_URL}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[3.5rem] items-center justify-center rounded-xl border-2 border-ink-950 px-6 py-3 text-center text-lg font-black transition hover:bg-ink-950/5"
              >
                Report attempted fraud on Chakshu
              </a>
            </li>
            <li>
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[3.5rem] items-center justify-center rounded-xl bg-leaf-600 px-6 py-3 text-center text-lg font-black text-white transition hover:bg-leaf-700"
              >
                Alert family on WhatsApp
              </a>
            </li>
          </ul>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void copyText(summary, "summary")}
              className="min-h-[3rem] rounded-xl border-2 border-ink-950/20 px-5 py-2 font-bold transition hover:border-ink-950"
            >
              Copy complaint summary
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[3rem] rounded-xl border-2 border-ink-950/20 px-5 py-2 font-bold transition hover:border-ink-950"
            >
              Download packet (print / PDF)
            </button>
          </div>
          {copied === "summary" && (
            <p role="status" className="mt-2 font-bold text-leaf-700">
              Summary copied — paste it into the portal or Chakshu form.
            </p>
          )}
        </div>

        <p className="mt-4 border-l-4 border-saffron-500 pl-4 text-[0.95rem]">
          Demo prototype — not an official government document. In production this hands off
          to the NCRP / Chakshu portal. No real FIR was filed and no real data was used.
        </p>

        <div className="no-print mt-6">
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[3.25rem] rounded-xl bg-ink-950 px-8 py-3 text-lg font-black text-white transition hover:bg-ink-800"
          >
            Shield the next call
          </button>
        </div>
      </main>
    </div>
  );
}
