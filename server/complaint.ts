import type { Complaint, EntityKind, FileAck, Turn } from "../src/lib/types.js";
import { analyze } from "./playbook.js";

/**
 * Complaint packet builder. Pure and browser-safe: only the shared
 * contract types plus the deterministic playbook engine.
 */

const LEGAL = [
  "BNS 308: extortion",
  "BNS 318: cheating",
  "BNS 319: cheating by personation",
  "IT Act 66C/66D: identity theft / cheating by personation using a computer resource",
];

const DEMO_COMPLAINANT: Complaint["complainant"] = {
  name: "Demo Complainant",
  phone: "+91-90000-00000",
  city: "Bengaluru",
};

function hashTranscript(transcript: Turn[]): number {
  const serial = JSON.stringify(transcript.map((turn) => [turn.speaker, turn.text]));
  let hash = 0;
  for (let i = 0; i < serial.length; i++) {
    hash = (Math.imul(hash, 31) + serial.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function firstEntity(entities: Complaint["entities"], kind: EntityKind): string | undefined {
  return entities.find((entity) => entity.kind === kind)?.value;
}

export function buildComplaint(
  transcript: Turn[],
  meta?: {
    startedAt?: number;
    durationSec?: number;
    caller?: string;
    complainant?: Complaint["complainant"];
  },
): Complaint {
  const analysis = analyze(
    transcript,
    meta?.startedAt !== undefined ? { startedAt: meta.startedAt } : undefined,
  );

  const firstAt = transcript.length > 0 ? (transcript[0]?.at ?? Date.now()) : Date.now();
  const lastAt =
    transcript.length > 0 ? (transcript[transcript.length - 1]?.at ?? firstAt) : firstAt;
  const startedAt = meta?.startedAt ?? firstAt;
  const durationSec =
    meta?.durationSec ?? Math.max(0, Math.round((lastAt - firstAt) / 1000));

  const id = `NCRP-2026-${String(10000 + (hashTranscript(transcript) % 90000))}`;

  return {
    id,
    createdAt: new Date().toISOString(),
    complainant: meta?.complainant ?? { ...DEMO_COMPLAINANT },
    incident: {
      startedAt: new Date(startedAt).toISOString(),
      durationSec,
      caller:
        meta?.caller ??
        firstEntity(analysis.entities, "callback") ??
        firstEntity(analysis.entities, "phone") ??
        "unknown",
      channel: "phone",
    },
    suspect: {
      claimedAgency: firstEntity(analysis.entities, "agency"),
      officer: firstEntity(analysis.entities, "officer"),
      caseId: firstEntity(analysis.entities, "case_id"),
      callback:
        firstEntity(analysis.entities, "callback") ?? firstEntity(analysis.entities, "phone"),
      upi: firstEntity(analysis.entities, "upi"),
      account: firstEntity(analysis.entities, "account"),
      amount: firstEntity(analysis.entities, "amount"),
    },
    archetype: analysis.archetype,
    stages: [...analysis.stages],
    transcript: transcript.map((turn) => ({ ...turn })),
    entities: analysis.entities.map((entity) => ({ ...entity })),
    legal: [...LEGAL],
    actions: { chakshu: true, familyAlert: true, helpline1930: true },
    status: "draft",
  };
}

export function mockFile(complaint: Complaint): { complaint: Complaint; ack: FileAck } {
  const filed: Complaint = { ...complaint, status: "filed_demo", ack: complaint.id };
  return {
    complaint: filed,
    ack: { ack: complaint.id, status: "under_review", eta: "24-48h" },
  };
}
