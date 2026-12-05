import { useCallback, useEffect, useRef, useState } from "react";
import { familyAlertText } from "./complaint";
import type { Complaint } from "./types";

export const CHAKSHU_URL = "https://sancharsaathi.gov.in/sfc";
export const CYBERPORTAL_URL = "https://cybercrime.gov.in";

export function isMobileDevice(): boolean {
  return typeof navigator !== "undefined" && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
}

export interface OfficialLinks {
  chakshu: string;
  portal: string;
  whatsapp: string;
  tel: string;
}

export function officialLinks(packet: Complaint): OfficialLinks {
  return {
    chakshu: CHAKSHU_URL,
    portal: CYBERPORTAL_URL,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(familyAlertText(packet))}`,
    tel: "tel:1930",
  };
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  return `${Math.floor(sec / 60)} min ${sec % 60} sec`;
}

export function formatMmSs(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return date.toLocaleDateString("en-IN", { dateStyle: "medium" });
}

export interface LegalRow {
  section: string;
  offence: string;
}

export const FIXED_LEGAL_ROWS: LegalRow[] = [
  { section: "BNS 308", offence: "Extortion" },
  { section: "BNS 318", offence: "Cheating" },
  { section: "BNS 319", offence: "Cheating by personation" },
  {
    section: "IT Act 66C / 66D",
    offence: "Identity theft and cheating by personation using a computer resource",
  },
];

const SECTION_CODE = /^((?:BNS|IT Act|IPC)\s*[\w/\s]*?\d[\w/\s]*?)\s*[:\-–]\s*(.+)$/i;

export function parseLegal(legal: string[]): { rows: LegalRow[]; fixed: boolean } {
  const rows: LegalRow[] = [];
  let parsed = 0;
  for (const raw of legal) {
    const text = raw.trim();
    if (!text) continue;
    const match = SECTION_CODE.exec(text);
    if (match?.[1] && match[2]) {
      parsed += 1;
      const offence = match[2].trim();
      rows.push({
        section: match[1].replace(/\s*\/\s*/g, " / ").trim(),
        offence: offence.charAt(0).toUpperCase() + offence.slice(1),
      });
    } else {
      rows.push({ section: "", offence: text });
    }
  }
  if (parsed === 0) return { rows: FIXED_LEGAL_ROWS, fixed: true };
  return { rows, fixed: false };
}

export function routingText(lostMoney: boolean, past = false): string {
  if (past) {
    return lostMoney
      ? "Routed to NCRP as online financial fraud. Call 1930 now: the first hour matters for freezing money."
      : "Routed to Chakshu as attempted fraud (report within 30 days). 1930 stays ready.";
  }
  return lostMoney
    ? "We will route this to NCRP as online financial fraud. Call 1930 now: the first hour matters for freezing money."
    : "We will route this to Chakshu as attempted fraud (report within 30 days) and keep 1930 ready.";
}

export function incidentSummary(packet: Complaint): string {
  const { claimedAgency, amount } = packet.suspect;
  const who = claimedAgency ? `Caller claimed to be ${claimedAgency}` : "Caller made an unsolicited call";
  const ask = amount ? ` and demanded ${amount}` : "";
  const kept =
    packet.incident.durationSec > 0
      ? ` Rao kept them on the line for ${formatDuration(packet.incident.durationSec)}.`
      : "";
  return `${who}${ask}.${kept}`;
}

export function complaintSummary(packet: Complaint): string {
  const { claimedAgency, upi, callback } = packet.suspect;
  const money = packet.lostMoney ? "Money was lost; helpline 1930 contacted." : "No money sent.";
  return `Bouncer draft ${packet.id}. Caller claimed: ${claimedAgency ?? "unknown agency"}${upi ? `, UPI ${upi}` : ""}${callback ? `, callback ${callback}` : ""}. ${money}`;
}

export interface CopyToast {
  message: string | null;
  copy: (text: string, message: string) => Promise<void>;
  show: (message: string) => void;
}

export function useCopyToast(durationMs = 2500): CopyToast {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = useCallback(
    (text: string) => {
      setMessage(text);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), durationMs);
    },
    [durationMs],
  );

  const copy = useCallback(
    async (text: string, text2: string) => {
      try {
        await navigator.clipboard.writeText(text);
        show(text2);
      } catch {
        setMessage(null);
      }
    },
    [show],
  );

  return { message, copy, show };
}

export function useIsDesktop(): boolean {
  const query = "(min-width: 1024px)";
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : true,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return matches;
}
