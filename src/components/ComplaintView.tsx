import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatMmSs,
  incidentSummary,
  isMobileDevice,
  officialLinks,
  parseLegal,
  routingText,
  useCopyToast,
  useIsDesktop,
} from "../lib/actions";
import type { Complaint, NcrpDetails } from "../lib/types";
import { ARCHETYPE_LABELS, ENTITY_LABELS, STAGE_LABELS } from "../lib/types";
import {
  Brand,
  DEMO_CALLER,
  EvidenceChip,
  Icon,
  ScamTag,
  Switch,
  btnPrimary,
  btnSecondary,
  card,
  linkText,
} from "./ui";

interface Props {
  packet: Complaint;
  filing: boolean;
  onFile: (reviewed: Complaint) => void;
  onBack: () => void;
}

interface Row {
  label: string;
  value: string | undefined;
  mono?: boolean;
}

interface ActionItem {
  key: string;
  label: string;
  icon?: "phone" | "document";
  href?: string;
  external?: boolean;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
}

const inputClass =
  "min-h-11 w-full rounded-[8px] border border-ink/15 bg-paper px-3 py-2 text-ink placeholder:text-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-green";

const sectionTitle = "font-display text-xl font-bold text-ink";

function Field({
  label,
  value,
  onChange,
  mono = false,
  type = "text",
  inputMode,
  placeholder,
  className = "",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  mono?: boolean;
  type?: string;
  inputMode?: "numeric" | "decimal" | "tel" | "text";
  placeholder?: string;
  className?: string;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[0.875rem] font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} ${mono ? "font-mono tabular-nums" : ""}`}
      />
    </div>
  );
}

function KeyValueList({ rows }: { rows: Row[] }) {
  return (
    <dl className="divide-y divide-ink/15">
      {rows.map((row) => (
        <div key={row.label} className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted">{row.label}</dt>
          <dd
            className={`text-right break-all ${row.value && row.mono !== false ? "font-mono tabular-nums" : ""} ${row.value ? "text-ink" : "text-muted"}`}
          >
            {row.value ?? "Not given"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Section({
  index,
  title,
  desktop,
  open = false,
  children,
}: {
  index: number;
  title: string;
  desktop: boolean;
  open?: boolean;
  children: ReactNode;
}) {
  if (desktop) {
    return (
      <section className="mt-8">
        <h2 className={`${sectionTitle} border-b border-ink/15 pb-2`}>
          {index}. {title}
        </h2>
        <div className="mt-4">{children}</div>
      </section>
    );
  }
  return (
    <details open={open} className={`${card} group mt-4 p-5`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-green [&::-webkit-details-marker]:hidden">
        <h2 className={sectionTitle}>
          {index}. {title}
        </h2>
        <Icon name="chevron" className="h-5 w-5 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function DesktopTable({ caption, rows }: { caption: string; rows: Row[] }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="mb-2 text-left text-[0.875rem] text-muted">{caption}</caption>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-ink/15">
            <th scope="row" className="w-2/5 py-3 pr-4 align-top font-semibold text-ink">
              {row.label}
            </th>
            <td
              className={`py-3 break-all ${row.value ? `text-ink ${row.mono === false ? "" : "font-mono tabular-nums"}` : "text-muted"}`}
            >
              {row.value ?? "Not given"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ExternalHint() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

function ActionButton({
  item,
  buttonRef,
  className,
}: {
  item: ActionItem;
  buttonRef?: React.Ref<HTMLAnchorElement | HTMLButtonElement>;
  className: string;
}) {
  const content = (
    <>
      {item.icon && <Icon name={item.icon} />}
      {item.label}
      {item.external && <ExternalHint />}
    </>
  );
  if (item.href) {
    return (
      <a
        ref={buttonRef as React.Ref<HTMLAnchorElement>}
        href={item.href}
        className={className}
        onClick={item.onClick}
        {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      ref={buttonRef as React.Ref<HTMLButtonElement>}
      type="button"
      className={className}
      onClick={item.onClick}
    >
      {content}
    </button>
  );
}

const FILING_STEPS = ["Encrypting evidence", "Generating packet", "Submitting"] as const;

export function ComplaintView({ packet, filing, onFile, onBack }: Props) {
  const desktop = useIsDesktop();
  const toast = useCopyToast();
  const links = useMemo(() => officialLinks(packet), [packet]);

  const [name, setName] = useState(packet.complainant.name);
  const [phone, setPhone] = useState(packet.complainant.phone);
  const [city, setCity] = useState(packet.complainant.city);
  const [lostMoney, setLostMoney] = useState(packet.lostMoney ?? false);
  const [bank, setBank] = useState(packet.ncrp?.bank ?? "");
  const [transactionId, setTransactionId] = useState(packet.ncrp?.transactionId ?? "");
  const [amount, setAmount] = useState(packet.ncrp?.amount ?? "");

  const [sheetOpen, setSheetOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const firstSheetAction = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (sheetOpen) {
      firstSheetAction.current?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setSheetOpen(false);
      };
      document.addEventListener("keydown", onKey);
      wasOpen.current = true;
      return () => document.removeEventListener("keydown", onKey);
    }
    if (wasOpen.current) {
      moreRef.current?.focus();
      wasOpen.current = false;
    }
    return undefined;
  }, [sheetOpen]);

  useEffect(() => {
    if (desktop) setSheetOpen(false);
  }, [desktop]);

  function handleFile() {
    const trimmed = {
      name: name.trim() || packet.complainant.name,
      phone: phone.trim() || packet.complainant.phone,
      city: city.trim() || packet.complainant.city,
    };
    const ncrp: NcrpDetails = {
      category: lostMoney ? "Online Financial Fraud" : "Other Cyber Crime",
    };
    if (lostMoney) {
      if (bank.trim()) ncrp.bank = bank.trim();
      if (transactionId.trim()) ncrp.transactionId = transactionId.trim();
      if (amount.trim()) ncrp.amount = amount.trim();
    }
    onFile({
      ...packet,
      complainant: trimmed,
      lostMoney,
      ncrp,
      actions: { ...packet.actions, chakshu: !lostMoney, helpline1930: true },
    });
  }

  const callItem: ActionItem = {
    key: "call",
    label: "Call 1930",
    icon: "phone",
    href: links.tel,
    onClick: (e) => {
      if (!isMobileDevice()) {
        e.preventDefault();
        void toast.copy("1930", "Number 1930 copied. Dial it from your phone.");
      }
    },
  };
  const chakshuItem: ActionItem = {
    key: "chakshu",
    label: "Report to Chakshu",
    href: links.chakshu,
    external: true,
  };
  const portalItem: ActionItem = {
    key: "portal",
    label: "File on cybercrime.gov.in",
    href: links.portal,
    external: true,
  };
  const familyItem: ActionItem = {
    key: "family",
    label: "Alert family on WhatsApp",
    href: links.whatsapp,
    external: true,
  };
  const downloadItem: ActionItem = {
    key: "download",
    label: "Download packet",
    icon: "document",
    onClick: () => window.print(),
  };
  const secondaryActions: ActionItem[] = lostMoney
    ? [callItem, portalItem, chakshuItem, familyItem, downloadItem]
    : [chakshuItem, callItem, portalItem, familyItem, downloadItem];

  const complainantFields = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Full name" value={name} onChange={setName} autoComplete="name" />
      <Field
        label="Phone"
        type="tel"
        value={phone}
        onChange={setPhone}
        mono
        inputMode="tel"
        autoComplete="tel"
      />
      <Field label="City & state" value={city} onChange={setCity} className="sm:col-span-2" />
    </div>
  );

  const incidentRows: Row[] = [
    { label: "Date & time", value: formatDateTime(packet.incident.startedAt), mono: false },
    { label: "Time wasted (mm:ss)", value: formatMmSs(packet.incident.durationSec) },
    { label: "Caller", value: packet.incident.caller || DEMO_CALLER },
    { label: "Channel", value: "Phone call", mono: false },
    { label: "Pattern", value: ARCHETYPE_LABELS[packet.archetype], mono: false },
  ];

  const suspectRows: Row[] = [
    { label: "Claimed agency", value: packet.suspect.claimedAgency, mono: false },
    { label: "Officer name", value: packet.suspect.officer, mono: false },
    { label: "Case ID", value: packet.suspect.caseId },
    { label: "Callback number", value: packet.suspect.callback },
    { label: "UPI ID", value: packet.suspect.upi },
    { label: "Bank account", value: packet.suspect.account },
    { label: "Amount demanded", value: packet.suspect.amount },
  ];

  const { rows: legalRows } = parseLegal(packet.legal);
  const known = packet.archetype !== "unknown";
  const stagesLine = packet.stages.map((s) => STAGE_LABELS[s]).join(" → ");

  const incidentBody = (
    <>
      {desktop ? (
        <DesktopTable caption="Incident details" rows={incidentRows} />
      ) : (
        <KeyValueList rows={incidentRows} />
      )}
      <p className="mt-4 text-ink">{incidentSummary(packet)}</p>
      {stagesLine && (
        <p className="mt-2 text-muted">
          <span className="font-semibold text-ink">Stages observed: </span>
          {stagesLine}
        </p>
      )}
    </>
  );

  const evidenceBody =
    packet.entities.length === 0 ? (
      <p className="text-muted">No identifiers were extracted on this call.</p>
    ) : desktop ? (
      <table className="w-full border-collapse text-left">
        <caption className="mb-2 text-left text-[0.875rem] text-muted">
          Identifiers extracted from the caller&apos;s own words
        </caption>
        <thead>
          <tr className="border-b border-ink text-[0.875rem]">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Type
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold">
              Value
            </th>
            <th scope="col" className="py-2 font-semibold">
              Confidence
            </th>
          </tr>
        </thead>
        <tbody>
          {packet.entities.map((e) => (
            <tr key={`${e.kind}:${e.value}`} className="border-b border-ink/15">
              <td className="py-3 pr-4">
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ochre" />
                  {ENTITY_LABELS[e.kind]}
                </span>
              </td>
              <td className="py-3 pr-4 font-mono break-all tabular-nums">{e.value}</td>
              <td className="py-3 tabular-nums">{Math.round(e.confidence * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : (
      <ul className="divide-y divide-ink/15">
        {packet.entities.map((e) => (
          <li key={`${e.kind}:${e.value}`} className="py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">{ENTITY_LABELS[e.kind]}</span>
              <span className="text-[0.875rem] text-muted tabular-nums">
                {Math.round(e.confidence * 100)}% confidence
              </span>
            </div>
            <div className="mt-1">
              <EvidenceChip>{e.value}</EvidenceChip>
            </div>
          </li>
        ))}
      </ul>
    );

  const legalBody = (
    <>
      {desktop ? (
        <table className="w-full border-collapse text-left">
          <caption className="mb-2 text-left text-[0.875rem] text-muted">
            Sections that may apply to this incident
          </caption>
          <thead>
            <tr className="border-b border-ink text-[0.875rem]">
              <th scope="col" className="w-1/3 py-2 pr-4 font-semibold">
                Section
              </th>
              <th scope="col" className="py-2 font-semibold">
                Offence
              </th>
            </tr>
          </thead>
          <tbody>
            {legalRows.map((r) => (
              <tr key={`${r.section}:${r.offence}`} className="border-b border-ink/15">
                <td className="py-3 pr-4 font-mono align-top">{r.section}</td>
                <td className="py-3">{r.offence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul className="divide-y divide-ink/15">
          {legalRows.map((r) => (
            <li key={`${r.section}:${r.offence}`} className="py-3">
              {r.section && <p className="font-mono">{r.section}</p>}
              <p className={r.section ? "text-muted" : ""}>{r.offence}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[0.875rem] text-muted">
        Drafted for guidance. The filing officer confirms the final sections.
      </p>
    </>
  );

  const transcriptBody = (
    <ol className="divide-y divide-ink/15">
      {packet.transcript.map((turn, i) => {
        const caller = turn.speaker === "scammer";
        return (
          <li key={`${turn.at}-${i}`} className="py-3">
            <p className="text-[0.8125rem]">
              <span className={`font-semibold ${caller ? "text-ember" : "text-green"}`}>
                {caller ? "Caller" : "Rao"}
              </span>
              <span className="ml-2 text-muted tabular-nums">
                {new Date(turn.at).toLocaleTimeString("en-IN")}
              </span>
            </p>
            <p className={`mt-1 ${caller ? "text-ember" : "text-ink"}`}>
              {caller ? `\u201C${turn.text}\u201D` : turn.text}
            </p>
          </li>
        );
      })}
    </ol>
  );

  const lossPanel = (
    <div className="rounded-[12px] border border-ink/15 bg-paper p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">Did you lose any money?</h2>
          <p className="text-muted">Turn on if a transfer or UPI payment already happened.</p>
        </div>
        <Switch
          checked={lostMoney}
          onChange={setLostMoney}
          label="Did you lose any money?"
          onText="Yes"
          offText="No"
        />
      </div>
      <p role="status" className="mt-3 font-semibold text-ink">
        {routingText(lostMoney)}
      </p>
      {lostMoney && (
        <div className="anim-rise mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field
            label="Bank or wallet"
            value={bank}
            onChange={setBank}
            placeholder="e.g. State Bank of India"
          />
          <Field
            label="Transaction ID / UTR"
            value={transactionId}
            onChange={setTransactionId}
            mono
            inputMode="numeric"
            placeholder="12-digit UTR"
          />
          <Field
            label="Amount lost (₹)"
            value={amount}
            onChange={setAmount}
            mono
            inputMode="decimal"
          />
        </div>
      )}
    </div>
  );

  const reference = (
    <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <dt className="text-[0.8125rem] text-muted">Reference</dt>
        <dd className="font-mono tabular-nums">{packet.id} (demo)</dd>
      </div>
      <div>
        <dt className="text-[0.8125rem] text-muted">Call length</dt>
        <dd>{formatDuration(packet.incident.durationSec)}</dd>
      </div>
      <div>
        <dt className="text-[0.8125rem] text-muted">Date</dt>
        <dd>{formatDate(packet.incident.startedAt)}</dd>
      </div>
    </dl>
  );

  const tag = (
    <ScamTag>
      {known
        ? `This matches a known scam pattern: ${ARCHETYPE_LABELS[packet.archetype]}`
        : "No known pattern yet"}
    </ScamTag>
  );

  const fileButton = (
    <button type="button" onClick={handleFile} disabled={filing} className={btnPrimary}>
      {filing ? "Filing… encrypting evidence" : "File complaint (demo)"}
    </button>
  );

  const filingList = filing && (
    <ol role="status" aria-label="Filing progress" className="mt-3 space-y-1 text-muted">
      {FILING_STEPS.map((step, i) => (
        <li key={step} className="flex items-center gap-2">
          <span className="font-mono text-[0.8125rem] tabular-nums">{i + 1}.</span>
          {step}
        </li>
      ))}
    </ol>
  );

  const toastLine = toast.message && (
    <p role="status" className="mt-3 font-semibold text-green">
      {toast.message}
    </p>
  );

  const topBar = (
    <header className="sticky top-0 z-20 border-b border-ink/15 bg-paper no-print">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-5 lg:h-[72px] lg:px-6">
        <Brand />
        <div className="flex items-center gap-3">
          <span className="hidden text-muted sm:inline">Draft complaint packet</span>
          <span className="rounded-[4px] border border-ink/15 px-2 py-1 font-mono text-[0.75rem] text-ink">
            DRAFT · DEMO
          </span>
        </div>
      </div>
    </header>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      {topBar}
      <main className="mx-auto max-w-[1200px] px-5 pt-6 pb-32 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:px-6 lg:pb-12">
        {desktop ? (
          <article className={`${card} print-sheet p-8 lg:col-span-8 lg:p-10`}>
            <header className="border-b border-ink/15 pb-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[0.8125rem] tracking-wide text-muted uppercase">
                    Prepared for NCRP / 1930 cyber crime helpline
                  </p>
                  <h1
                    tabIndex={-1}
                    className="mt-2 font-display text-[36px] leading-tight font-bold outline-none"
                  >
                    Cyber-crime complaint packet
                  </h1>
                </div>
                {tag}
              </div>
              {reference}
            </header>
            <div className="mt-6">{lossPanel}</div>
            <Section index={1} title="Complainant (editable demo values)" desktop>
              {complainantFields}
            </Section>
            <Section index={2} title="Incident" desktop>
              {incidentBody}
            </Section>
            <Section index={3} title="Suspect" desktop>
              <DesktopTable caption="Details claimed by the caller" rows={suspectRows} />
            </Section>
            <Section index={4} title="Evidence" desktop>
              {evidenceBody}
            </Section>
            <Section index={5} title="Applicable legal sections" desktop>
              {legalBody}
            </Section>
            <Section index={6} title="Transcript" desktop>
              {transcriptBody}
            </Section>
          </article>
        ) : (
          <div className="print-sheet">
            <h1 tabIndex={-1} className="font-display text-[28px] leading-tight font-bold outline-none">
              Cyber-crime complaint packet
            </h1>
            <div className="mt-3">{tag}</div>
            {reference}
            <div className="mt-6">{lossPanel}</div>
            <Section index={1} title="Complainant" desktop={false} open>
              {complainantFields}
            </Section>
            <Section index={2} title="Incident" desktop={false} open>
              {incidentBody}
            </Section>
            <Section index={3} title="Suspect" desktop={false}>
              <KeyValueList rows={suspectRows} />
            </Section>
            <Section index={4} title="Evidence" desktop={false}>
              {evidenceBody}
            </Section>
            <Section index={5} title="Applicable legal sections" desktop={false}>
              {legalBody}
            </Section>
            <Section index={6} title="Transcript" desktop={false}>
              {transcriptBody}
            </Section>
          </div>
        )}

        {desktop && (
          <aside className={`${card} no-print sticky top-24 p-6 lg:col-span-4`}>
            <h2 className={sectionTitle}>Next actions</h2>
            <div className="mt-4 flex flex-col gap-3">
              {fileButton}
              {filingList}
              {secondaryActions.map((item) => (
                <ActionButton key={item.key} item={item} className={`${btnSecondary} w-full`} />
              ))}
              <button type="button" onClick={onBack} className={`${linkText} self-start`}>
                Back to call
              </button>
            </div>
            {toastLine}
            <p className="mt-4 text-[0.875rem] text-muted">
              Demo prototype — not an official government document.
            </p>
          </aside>
        )}
      </main>

      {!desktop && (
        <div className="no-print">
          {sheetOpen && (
            <>
              <button
                type="button"
                aria-label="Close actions"
                onClick={() => setSheetOpen(false)}
                className="fixed inset-0 z-30 cursor-default bg-transparent"
              />
              <div
                id="more-actions"
                role="group"
                aria-label="More actions"
                className="pb-safe fixed inset-x-0 bottom-[84px] z-40 flex flex-col gap-3 rounded-t-[16px] bg-surface p-5 shadow-raised"
              >
                {secondaryActions.map((item, i) => (
                  <ActionButton
                    key={item.key}
                    item={item}
                    buttonRef={i === 0 ? firstSheetAction : undefined}
                    className={`${btnSecondary} w-full`}
                  />
                ))}
                <button type="button" onClick={onBack} className={`${linkText} self-start`}>
                  Back to call
                </button>
                {toastLine}
                <p className="text-[0.875rem] text-muted">
                  Demo prototype — not an official government document.
                </p>
              </div>
            </>
          )}
          <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-paper px-5 pt-3">
            {filingList}
            <div className="flex gap-3 pb-3">
              <button
                type="button"
                onClick={handleFile}
                disabled={filing}
                className={`${btnPrimary} flex-1`}
              >
                {filing ? "Filing… encrypting evidence" : "File complaint (demo)"}
              </button>
              <button
                ref={moreRef}
                type="button"
                aria-expanded={sheetOpen}
                aria-controls="more-actions"
                onClick={() => setSheetOpen((o) => !o)}
                className={btnSecondary}
              >
                More
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
