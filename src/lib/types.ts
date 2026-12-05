/**
 * Shared contract between the browser and the server.
 *
 * The server owns every field except `reply`: stage, archetype, prediction and
 * entities are computed deterministically from the caller's words, never by
 * the model. Keep this file free of runtime dependencies so both sides can
 * import it.
 */

export const STAGES = [
  "contact",
  "authority",
  "case",
  "fear",
  "isolation",
  "urgency",
  "extraction",
  "payment",
] as const;
export type Stage = (typeof STAGES)[number];

export const ARCHETYPES = [
  "digital_arrest",
  "kyc_block",
  "voice_clone",
  "delivery_fee",
  "unknown",
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const ARCHETYPE_LABELS: Record<Archetype, string> = {
  digital_arrest: "Digital arrest",
  kyc_block: "KYC / account block",
  voice_clone: "Voice-clone family emergency",
  delivery_fee: "Delivery / parcel fee",
  unknown: "Not yet identified",
};

export const STAGE_LABELS: Record<Stage, string> = {
  contact: "Contact",
  authority: "Authority",
  case: "Case",
  fear: "Fear",
  isolation: "Isolation",
  urgency: "Urgency",
  extraction: "Extraction",
  payment: "Payment",
};

export type Speaker = "scammer" | "rao";

export interface Turn {
  speaker: Speaker;
  text: string;
  /** Epoch milliseconds. */
  at: number;
}

export const ENTITY_KINDS = [
  "agency",
  "officer",
  "case_id",
  "phone",
  "callback",
  "upi",
  "account",
  "ifsc",
  "amount",
  "link",
] as const;
export type EntityKind = (typeof ENTITY_KINDS)[number];

export const ENTITY_LABELS: Record<EntityKind, string> = {
  agency: "Claimed agency",
  officer: "Officer name",
  case_id: "Case ID",
  phone: "Phone number",
  callback: "Callback number",
  upi: "UPI ID",
  account: "Bank account",
  ifsc: "IFSC",
  amount: "Amount demanded",
  link: "Link / app",
};

export interface Entity {
  kind: EntityKind;
  value: string;
  /** 0.6 to 0.95, by pattern strength. */
  confidence: number;
}

/** Deterministic output of the playbook engine. Pure function of the transcript. */
export interface Analysis {
  stage: Stage;
  /** Distinct stages reached, in the order they were first reached. */
  stages: Stage[];
  archetype: Archetype;
  /** 0 to 1. */
  confidence: number;
  prediction: string;
  entities: Entity[];
  shouldEnd: boolean;
}

export interface AgentRequest {
  /** Prior turns, oldest first. Does not include `text`. */
  transcript: Turn[];
  /** The scammer's latest line. */
  text: string;
  /** Epoch milliseconds when the call was answered. */
  startedAt?: number;
}

export interface AgentResult extends Analysis {
  reply: string;
  source: "gemini" | "fallback";
  tokens?: number;
}

export interface Suspect {
  claimedAgency?: string;
  officer?: string;
  caseId?: string;
  callback?: string;
  upi?: string;
  account?: string;
  amount?: string;
}

export interface NcrpDetails {
  category: "Online Financial Fraud" | "Other Cyber Crime";
  bank?: string;
  transactionId?: string;
  amount?: string;
}

export interface Complaint {
  /** Draft reference, NCRP-2026-XXXXX (demo). */
  id: string;
  createdAt: string;
  complainant: { name: string; phone: string; city: string };
  incident: {
    startedAt: string;
    durationSec: number;
    caller: string;
    channel: "phone";
  };
  suspect: Suspect;
  archetype: Archetype;
  stages: Stage[];
  transcript: Turn[];
  entities: Entity[];
  legal: string[];
  /** Set by the victim on the packet screen. Routes to NCRP (true) or Chakshu (false). */
  lostMoney?: boolean;
  /** NCRP financial-fraud fields, filled only when money was lost. */
  ncrp?: NcrpDetails;
  actions: { chakshu: boolean; familyAlert: boolean; helpline1930: boolean };
  status: "draft" | "filed_demo";
  ack?: string;
}

export interface FileAck {
  ack: string;
  status: "under_review";
  eta: string;
}

/** Hard caps shared by client and server. */
export const LIMITS = {
  maxTurns: 30,
  maxTextChars: 1200,
  maxEntities: 12,
  maxScammerTurns: 12,
  maxCallMs: 8 * 60 * 1000,
  promptTurns: 6,
} as const;
