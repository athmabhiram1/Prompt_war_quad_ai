import type { Analysis, Archetype, Entity, Stage, Turn } from "../src/lib/types.js";
import { ARCHETYPES, LIMITS, STAGES } from "../src/lib/types.js";

/**
 * Deterministic playbook engine. Pure: no I/O, no randomness, no model.
 * Owns stage, archetype, prediction, entities and shouldEnd.
 */

export const STAGE_SIGNALS: Record<Stage, string[]> = {
  contact: [],
  authority: [
    "cbi",
    "police",
    "customs",
    "officer",
    "inspector",
    "income tax",
    "bank",
    "fedex",
    "dhl",
    "blue dart",
    "courier",
    "trai",
  ],
  case: [
    "case",
    "complaint",
    "fir",
    "warrant",
    "badge",
    "id number",
    "reference number",
    "parcel",
    "passport",
    "mdma",
  ],
  fear: [
    "arrest",
    "jail",
    "money laundering",
    "illegal",
    "drugs",
    "passport",
    "blocked",
    "warrant",
    "digital arrest",
  ],
  isolation: [
    "don't tell",
    "do not tell",
    "confidential",
    "stay on the call",
    "don't hang up",
    "alone",
    "skype",
    "whatsapp video",
  ],
  urgency: ["now", "immediately", "2 hours", "today", "last chance", "expire", "urgent", "deadline"],
  extraction: [
    "otp",
    "cvv",
    "pin",
    "anydesk",
    "screen share",
    "install",
    "apk",
    "aadhaar",
    "pan",
    "card number",
    "net banking",
  ],
  payment: [
    "upi",
    "bank account",
    "safe account",
    "transfer",
    "pay",
    "₹",
    "gift card",
    "crypto",
    "ifsc",
    "refundable",
  ],
};

export const ARCHETYPE_SIGNALS: Record<Archetype, string[]> = {
  digital_arrest: [
    "cbi",
    "police",
    "customs",
    "digital arrest",
    "parcel",
    "mdma",
    "passport",
    "money laundering",
    "warrant",
    "case",
  ],
  kyc_block: [
    "kyc",
    "account blocked",
    "pan",
    "aadhaar",
    "update",
    "link",
    "apk",
    "anydesk",
    "otp",
    "cvv",
    "net banking",
    "expire",
  ],
  voice_clone: [
    "accident",
    "hospital",
    "police station",
    "don't call",
    "new number",
    "maa",
    "beta",
    "papa",
    "urgent",
  ],
  delivery_fee: [
    "parcel",
    "courier",
    "delivery",
    "customs",
    "clearance",
    "fee",
    "reschedule",
    "tracking",
    "address",
  ],
  unknown: [],
};

export const NEXT_MOVE: Record<Archetype, Partial<Record<Stage, string>>> = {
  digital_arrest: {
    authority: "They will name a case and a fake officer.",
    case: "They will threaten arrest to create fear.",
    fear: "They will tell you not to tell your family.",
    isolation: "They will rush you to a 'safe account'.",
    urgency: "They will ask for a UPI transfer.",
    extraction: "They will ask you to install AnyDesk or share an OTP.",
    payment: "They will give a UPI ID and a deadline.",
  },
  kyc_block: {
    authority: "They will claim to be your bank.",
    case: "They will say your KYC expires today.",
    fear: "They will say your account will be blocked.",
    isolation: "They will tell you not to visit the branch.",
    urgency: "They will send a link or APK.",
    extraction: "They will ask for an OTP or CVV.",
    payment: "They will drain the account.",
  },
  voice_clone: {
    contact: "They will claim to be a family member in trouble.",
    fear: "They will cry and rush you.",
    isolation: "They will say don't call anyone else.",
    urgency: "They will ask for money now.",
    payment: "They will give a new UPI ID.",
  },
  delivery_fee: {
    authority: "They will claim to be a courier or customs.",
    case: "They will give a fake tracking ID.",
    urgency: "They will say the parcel will be returned.",
    payment: "They will ask for a small fee via link or UPI.",
  },
  unknown: {},
};

const DEFAULT_PREDICTION =
  "They will keep stalling and ask for money or an OTP. Ask them to repeat the details.";

/* ------------------------------------------------------------------ */
/* Spoken-digit normalization                                          */
/* ------------------------------------------------------------------ */

const DIGIT_WORDS: Record<string, string> = {
  zero: "0",
  oh: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
};

const WORD_ALT = "zero|oh|one|two|three|four|five|six|seven|eight|nine";

function wordToDigit(word: string): string {
  return DIGIT_WORDS[word.toLowerCase()] ?? word;
}

/**
 * Normalize speech-to-text artifacts before entity matching:
 * "nine eight seven six" -> "9876", "at the rate of" -> "@".
 * Case-preserving otherwise so officer-name matching still works.
 */
export function normalizeSpokenNumbers(text: string): string {
  let out = text.replace(/\bat\s+the\s+rate\s+of\b/gi, "@");
  out = out.replace(
    new RegExp(`\\b(double|triple)\\s+(${WORD_ALT})\\b`, "gi"),
    (_m, mult: string, word: string) => {
      const d = wordToDigit(word);
      return String(mult).toLowerCase() === "triple" ? d + d + d : d + d;
    },
  );
  out = out.replace(new RegExp(`\\b(${WORD_ALT})\\b`, "gi"), (m) => wordToDigit(m));
  out = out.replace(/\s*@\s*/g, "@");
  // Join spaced/hyphenated digit runs: "9 8 7 6" -> "9876".
  out = out.replace(/(\d)(?:[\s-]*(\d))+/g, (m) => m.replace(/[\s-]/g, ""));
  return out;
}

/* ------------------------------------------------------------------ */
/* Stage + archetype scoring                                           */
/* ------------------------------------------------------------------ */

function scoreStage(lowered: string): Stage | null {
  let best: Stage | null = null;
  let bestScore = 0;
  for (const stage of STAGES) {
    const signals = STAGE_SIGNALS[stage] ?? [];
    let score = 0;
    for (const signal of signals) {
      if (lowered.includes(signal)) score++;
    }
    // Ties go to the later stage.
    if (score > 0 && score >= bestScore) {
      best = stage;
      bestScore = score;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/* Entity extraction                                                   */
/* ------------------------------------------------------------------ */

const PHONE_RE = /(?:\+91[\s-]?)?[6-9]\d{9}/g;
const CALLBACK_RE =
  /(?:call(?:\s*me)?\s*on|my\s*number\s*is|call\s*back(?:\s*(?:on|at|me))?|reach\s*me(?:\s*(?:on|at))?|contact\s*me(?:\s*(?:on|at))?)[^\d+]{0,20}((?:\+91[\s-]?)?[6-9]\d{9})/gi;
const UPI_RE = /\b[\w.-]+@(?:ybl|okaxis|oksbi|paytm|upi|sbi|hdfcbank|icici|axl|ibl)\b/gi;
const ACCOUNT_RE = /\b\d{9,18}\b/g;
const IFSC_RE = /\b[A-Za-z]{4}0[A-Za-z0-9]{6}\b/g;
const CASE_ID_RE = /\b[A-Z]{2,6}[/-]\d{2,4}[/-]\d{3,6}\b/gi;
const CASE_WORD_RE = /\bcase\s*(?:no\.?|number|id)?\s*:?\s*([A-Za-z0-9][A-Za-z0-9/-]{2,19})/gi;
const FIR_WORD_RE = /\bfir\s*(?:no\.?|number)?\s*:?\s*([A-Za-z0-9][A-Za-z0-9/-]{2,19})/gi;
const AMOUNT_RE = /(?:₹|rs\.?|inr\b|rupees\b)\s*[\d,]+(?:\.\d{1,2})?/gi;
const LAKH_RE = /\b\d[\d,]*\s*(?:lakh|lac|crore)s?\b/gi;
const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;
const APK_RE = /\b[\w-]+\.apk\b/gi;
const REMOTE_APP_RE = /\b(anydesk|teamviewer|rustdesk|quicksupport)\b/gi;
const OFFICER_RE = /(?:[Ii]nspector|[Oo]fficer)\s+([A-Z][a-zA-Z']+(?:\s+[A-Z][a-zA-Z']+){0,2})/g;
const OFFICER_LOOSE_RE = /(?:inspector|officer)\s+([A-Za-z']+)/i;
const OFFICER_STOPWORDS = new Set([
  "will",
  "is",
  "the",
  "said",
  "told",
  "from",
  "here",
  "there",
  "this",
  "that",
  "your",
  "you",
  "sir",
  "please",
  "and",
  "has",
  "have",
  "with",
  "about",
]);

const AGENCIES: Array<[RegExp, string]> = [
  [/\bcbi\b/i, "CBI"],
  [/\bpolice\b/i, "Police"],
  [/\bcustoms?\b/i, "Customs"],
  [/\bfed\s*ex\b/i, "FedEx"],
  [/\bfedex\b/i, "FedEx"],
  [/\bdhl\b/i, "DHL"],
  [/\bblue\s*dart\b/i, "Blue Dart"],
  [/\btrai\b/i, "TRAI"],
  [/\bsbi\b/i, "SBI"],
  [/\bhdfc\b/i, "HDFC"],
  [/\bicici\b/i, "ICICI"],
  [/\brbi\b/i, "RBI"],
  [/\bincome\s*tax\b/i, "Income Tax"],
  [/\bnarcotics\b/i, "Narcotics"],
];

function cleanToken(value: string): string {
  return value.replace(/^[^\w₹+@.]+|[.,;:'")\]]+$/g, "").trim();
}

function extractEntities(scammerTexts: string[]): Entity[] {
  const raw = normalizeSpokenNumbers(scammerTexts.join("\n"));
  const lowered = raw.toLowerCase();
  const all: Entity[] = [];

  // Agency keywords.
  for (const [re, label] of AGENCIES) {
    if (re.test(raw)) all.push({ kind: "agency", value: label, confidence: 0.7 });
  }

  // Officer name after "inspector/officer <Name>".
  OFFICER_RE.lastIndex = 0;
  let officerFound = false;
  for (let m = OFFICER_RE.exec(raw); m !== null; m = OFFICER_RE.exec(raw)) {
    const name = cleanToken(m[1] ?? "");
    if (name) {
      all.push({ kind: "officer", value: name, confidence: 0.8 });
      officerFound = true;
    }
  }
  if (!officerFound) {
    const loose = OFFICER_LOOSE_RE.exec(raw);
    const word = cleanToken(loose?.[1] ?? "");
    if (word && !OFFICER_STOPWORDS.has(word.toLowerCase())) {
      all.push({
        kind: "officer",
        value: word.charAt(0).toUpperCase() + word.slice(1),
        confidence: 0.6,
      });
    }
  }

  // Case IDs: structured pattern or "case <alphanumeric>".
  CASE_ID_RE.lastIndex = 0;
  for (let m = CASE_ID_RE.exec(raw); m !== null; m = CASE_ID_RE.exec(raw)) {
    const value = cleanToken(m[0] ?? "");
    if (value) all.push({ kind: "case_id", value, confidence: 0.85 });
  }
  for (const re of [CASE_WORD_RE, FIR_WORD_RE]) {
    re.lastIndex = 0;
    for (let m = re.exec(raw); m !== null; m = re.exec(raw)) {
      const value = cleanToken(m[1] ?? "");
      if (value) all.push({ kind: "case_id", value, confidence: 0.85 });
    }
  }

  // Callback numbers ("call me on …").
  CALLBACK_RE.lastIndex = 0;
  for (let m = CALLBACK_RE.exec(raw); m !== null; m = CALLBACK_RE.exec(raw)) {
    const value = (m[1] ?? "").replace(/[\s-]/g, "");
    if (value) all.push({ kind: "callback", value, confidence: 0.85 });
  }

  // Phones.
  PHONE_RE.lastIndex = 0;
  for (let m = PHONE_RE.exec(raw); m !== null; m = PHONE_RE.exec(raw)) {
    const value = (m[0] ?? "").replace(/[\s-]/g, "");
    if (value) {
      all.push({ kind: "phone", value, confidence: value.startsWith("+") ? 0.95 : 0.9 });
    }
  }

  // UPI IDs (bank handles only — never plain emails).
  UPI_RE.lastIndex = 0;
  for (let m = UPI_RE.exec(raw); m !== null; m = UPI_RE.exec(raw)) {
    const value = cleanToken(m[0] ?? "");
    if (value) all.push({ kind: "upi", value, confidence: 0.95 });
  }

  // Bank accounts: long digit runs near "account" / "a/c".
  ACCOUNT_RE.lastIndex = 0;
  for (let m = ACCOUNT_RE.exec(raw); m !== null; m = ACCOUNT_RE.exec(raw)) {
    const match = m[0] ?? "";
    const index = m.index ?? 0;
    const window = lowered.slice(Math.max(0, index - 40), index + match.length + 40);
    if (window.includes("account") || window.includes("a/c")) {
      all.push({ kind: "account", value: match, confidence: 0.8 });
    }
  }

  // IFSC: 4 letters + 0 + 6 alphanumerics.
  IFSC_RE.lastIndex = 0;
  for (let m = IFSC_RE.exec(raw); m !== null; m = IFSC_RE.exec(raw)) {
    const value = cleanToken(m[0] ?? "").toUpperCase();
    if (value) all.push({ kind: "ifsc", value, confidence: 0.95 });
  }

  // Amounts: ₹/Rs/INR/rupees, or lakh/crore phrasing.
  AMOUNT_RE.lastIndex = 0;
  for (let m = AMOUNT_RE.exec(raw); m !== null; m = AMOUNT_RE.exec(raw)) {
    const value = cleanToken(m[0] ?? "");
    if (value) all.push({ kind: "amount", value, confidence: 0.9 });
  }
  LAKH_RE.lastIndex = 0;
  for (let m = LAKH_RE.exec(raw); m !== null; m = LAKH_RE.exec(raw)) {
    const value = cleanToken(m[0] ?? "");
    if (value) all.push({ kind: "amount", value, confidence: 0.85 });
  }

  // Links / APK / remote-access app names.
  URL_RE.lastIndex = 0;
  for (let m = URL_RE.exec(raw); m !== null; m = URL_RE.exec(raw)) {
    const value = cleanToken(m[0] ?? "");
    if (value) all.push({ kind: "link", value, confidence: 0.75 });
  }
  for (const re of [APK_RE, REMOTE_APP_RE]) {
    re.lastIndex = 0;
    for (let m = re.exec(raw); m !== null; m = re.exec(raw)) {
      const value = cleanToken(m[0] ?? "");
      if (value) all.push({ kind: "link", value, confidence: 0.75 });
    }
  }

  // Dedupe by kind + value (case-insensitive), then cap.
  const seen = new Set<string>();
  const deduped = all.filter((entity) => {
    const key = `${entity.kind} ${entity.value.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return deduped.slice(0, LIMITS.maxEntities);
}

/* ------------------------------------------------------------------ */
/* analyze                                                             */
/* ------------------------------------------------------------------ */

export function analyze(transcript: Turn[], opts?: { startedAt?: number; now?: number }): Analysis {
  const scammerTexts = transcript
    .filter((turn) => turn.speaker === "scammer")
    .map((turn) => turn.text);

  // Stage: highest-scoring stage wins per turn, ties go later, no match keeps previous.
  let stage: Stage = "contact";
  const stages: Stage[] = ["contact"];
  for (const text of scammerTexts) {
    const next = scoreStage(normalizeSpokenNumbers(text).toLowerCase());
    if (next !== null && STAGES.indexOf(next) > STAGES.indexOf(stage)) {
      stage = next;
      stages.push(next);
    }
  }

  // Archetype: highest-scoring set over the whole transcript; unknown below 2 matches.
  const full = normalizeSpokenNumbers(scammerTexts.join("\n")).toLowerCase();
  let archetype: Archetype = "unknown";
  let bestMatches = 0;
  let bestTotal = 1;
  for (const candidate of ARCHETYPES) {
    if (candidate === "unknown") continue;
    const signals = ARCHETYPE_SIGNALS[candidate] ?? [];
    let matches = 0;
    for (const signal of signals) {
      if (full.includes(signal)) matches++;
    }
    if (matches > bestMatches) {
      bestMatches = matches;
      bestTotal = Math.max(1, signals.length);
      archetype = candidate;
    }
  }
  if (bestMatches < 2) {
    archetype = "unknown";
  }
  const confidence = archetype === "unknown" ? 0 : Math.min(1, bestMatches / bestTotal);

  const moves = NEXT_MOVE[archetype] ?? {};
  const prediction = moves[stage] ?? DEFAULT_PREDICTION;

  const entities = extractEntities(scammerTexts);

  // End conditions.
  const scammerTurns = scammerTexts.length;
  const lastAt = transcript.length > 0 ? (transcript[transcript.length - 1]?.at ?? 0) : 0;
  const now = opts?.now ?? lastAt;
  const timeUp =
    opts?.startedAt !== undefined && now - opts.startedAt >= LIMITS.maxCallMs;
  const turnsUp = scammerTurns >= LIMITS.maxScammerTurns;
  const otpAsk = scammerTexts.some((text) => /otp|cvv/i.test(text));
  let fakeOtps = 0;
  for (const turn of transcript) {
    if (turn.speaker === "rao" && /\b\d{4,6}\b/.test(turn.text)) fakeOtps++;
  }
  const otpTrap = otpAsk && fakeOtps >= 2;
  const EVIDENCE_KINDS: ReadonlySet<string> = new Set([
    "case_id",
    "upi",
    "account",
    "amount",
    "callback",
  ]);
  const evidenceKinds = new Set(
    entities.filter((e) => EVIDENCE_KINDS.has(e.kind)).map((e) => e.kind),
  );
  const hasPaymentRail = evidenceKinds.has("upi") || evidenceKinds.has("account");
  const paymentReady = stage === "payment" && evidenceKinds.size >= 3 && hasPaymentRail;
  const shouldEnd = paymentReady || turnsUp || timeUp || otpTrap;

  return { stage, stages, archetype, confidence, prediction, entities, shouldEnd };
}
