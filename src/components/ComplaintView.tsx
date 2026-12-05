import type { Complaint } from "../lib/types";
import { ARCHETYPE_LABELS, ENTITY_LABELS, STAGE_LABELS } from "../lib/types";

interface Props {
  packet: Complaint;
  filing: boolean;
  onFile: () => void;
  onBack: () => void;
}

export function ComplaintView({ packet, filing, onFile, onBack }: Props) {
  const suspectRows: [string, string | undefined][] = [
    ["Claimed agency", packet.suspect.claimedAgency],
    ["Officer name", packet.suspect.officer],
    ["Case ID", packet.suspect.caseId],
    ["Callback number", packet.suspect.callback],
    ["UPI ID", packet.suspect.upi],
    ["Bank account", packet.suspect.account],
    ["Amount demanded", packet.suspect.amount],
  ];

  return (
    <div className="min-h-screen bg-cream-100 text-ink-950">
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <p className="text-sm font-black tracking-widest text-saffron-700 uppercase">
          Step 3 of 3 · Evidence → packet
        </p>
        <h1 className="mt-2 font-display text-4xl font-black sm:text-5xl">
          Complaint packet, ready to file
        </h1>
        <p className="mt-3 text-xl">
          Built only from what the caller said on the call. Review it, then file.
        </p>

        <div className="print-area mt-8 space-y-6 rounded-3xl border-2 border-ink-950 bg-cream-50 p-6 shadow-[6px_6px_0_#0a0f1c] sm:p-8">
          {/* Header */}
          <header className="border-b-2 border-ink-950/15 pb-5">
            <h2 className="font-display text-2xl font-black">
              Cyber-crime complaint — draft packet
            </h2>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-lg sm:grid-cols-3">
              <div>
                <dt className="text-sm font-bold tracking-widest uppercase opacity-60">Reference</dt>
                <dd className="font-mono font-black">{packet.id} (demo)</dd>
              </div>
              <div>
                <dt className="text-sm font-bold tracking-widest uppercase opacity-60">Pattern</dt>
                <dd className="font-bold">{ARCHETYPE_LABELS[packet.archetype]}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold tracking-widest uppercase opacity-60">Call length</dt>
                <dd className="font-bold">
                  {Math.floor(packet.incident.durationSec / 60)} min {packet.incident.durationSec % 60} sec
                </dd>
              </div>
            </dl>
          </header>

          {/* Suspect */}
          <section aria-labelledby="suspect-heading">
            <h3 id="suspect-heading" className="text-xl font-black">
              Suspect details <span className="font-medium">(as claimed by the caller)</span>
            </h3>
            <table className="mt-3 w-full border-collapse overflow-hidden rounded-xl text-left">
              <caption className="sr-only">
                Details claimed by the caller during the call
              </caption>
              <tbody>
                {suspectRows.map(([label, value]) => (
                  <tr key={label} className="border-b border-ink-950/10">
                    <th scope="row" className="w-2/5 py-2 pr-4 align-top font-bold">
                      {label}
                    </th>
                    <td className="py-2 font-mono">{value ?? "— not given"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Stages */}
          <section aria-labelledby="stages-heading">
            <h3 id="stages-heading" className="text-xl font-black">
              Playbook stages observed
            </h3>
            <p className="mt-2">
              {packet.stages.map((s) => STAGE_LABELS[s]).join(" → ")}
            </p>
          </section>

          {/* Entities */}
          <section aria-labelledby="entities-heading">
            <h3 id="entities-heading" className="text-xl font-black">
              Evidence table ({packet.entities.length})
            </h3>
            {packet.entities.length === 0 ? (
              <p className="mt-2">No identifiers were extracted on this call.</p>
            ) : (
              <table className="mt-3 w-full border-collapse text-left">
                <caption className="sr-only">Identifiers extracted from the call</caption>
                <thead>
                  <tr className="border-b-2 border-ink-950">
                    <th scope="col" className="py-2 pr-4">Type</th>
                    <th scope="col" className="py-2 pr-4">Value</th>
                    <th scope="col" className="py-2">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {packet.entities.map((e) => (
                    <tr key={`${e.kind}:${e.value}`} className="border-b border-ink-950/10">
                      <td className="py-2 pr-4 font-bold">{ENTITY_LABELS[e.kind]}</td>
                      <td className="py-2 pr-4 font-mono break-all">{e.value}</td>
                      <td className="py-2">{Math.round(e.confidence * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {/* Transcript */}
          <section aria-labelledby="packet-transcript-heading">
            <h3 id="packet-transcript-heading" className="text-xl font-black">
              Full transcript ({packet.transcript.length} turns)
            </h3>
            <ol className="mt-3 space-y-3">
              {packet.transcript.map((turn, i) => (
                <li key={`${turn.at}-${i}`} className="rounded-xl bg-ink-950/5 p-3">
                  <p className="text-sm font-black tracking-widest uppercase opacity-60">
                    {turn.speaker === "scammer" ? "Caller" : "Rao · Bouncer"} ·{" "}
                    {new Date(turn.at).toLocaleTimeString("en-IN")}
                  </p>
                  <p className="mt-1">
                    {turn.speaker === "scammer" ? `“${turn.text}”` : turn.text}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* Legal */}
          <section aria-labelledby="legal-heading">
            <h3 id="legal-heading" className="text-xl font-black">
              Legal sections that may apply
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              {packet.legal.map((section) => (
                <li key={section}>{section}</li>
              ))}
            </ul>
            <p className="mt-2 text-[0.95rem] opacity-70">
              Drafted for guidance only — the filing officer confirms the final sections.
            </p>
          </section>
        </div>

        <div className="no-print mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onFile}
            disabled={filing}
            className="min-h-[3.25rem] rounded-xl bg-ink-950 px-8 py-3 text-lg font-black text-white transition hover:bg-ink-800 disabled:opacity-50"
          >
            {filing ? "Filing… encrypting evidence" : "File complaint (demo)"}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[3.25rem] rounded-xl border-2 border-ink-950 px-6 py-3 text-lg font-bold transition hover:bg-ink-950/5"
          >
            Back to call
          </button>
        </div>
        <p className="mt-4 text-[0.95rem] opacity-70">
          Demo prototype — not an official government document.
        </p>
      </main>
    </div>
  );
}
