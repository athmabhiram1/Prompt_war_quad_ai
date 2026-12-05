import { describe, expect, it } from "vitest";
import { analyze } from "../server/playbook.js";
import type { Turn } from "../src/lib/types.js";

const T0 = 1_769_000_000_000;

function scammer(text: string, at: number = T0): Turn {
  return { speaker: "scammer", text, at };
}

function convo(...texts: string[]): Turn[] {
  return texts.map((text, i) => scammer(text, T0 + i * 60_000));
}

/** Appendix A scammer opening lines (first scammer turn of each script). */
const DIGITAL_ARREST_OPEN =
  "This is Inspector Sharma from CBI Mumbai. Is this Mr. Rao?";
const DIGITAL_ARREST_SECOND =
  "We have a parcel in your name with 5 passports and MDMA. A case is registered. You are under digital arrest.";
const KYC_OPEN =
  "Your SBI account is blocked. KYC expires today. Install this APK.";
const KYC_SECOND = "No time. Share the OTP.";
const CLONE_OPEN =
  "Maa, I had an accident. Please send Rs 50,000 to this UPI. Don't call Papa.";
const CLONE_SECOND = "Maa, please, hurry.";
const DELIVERY_OPEN =
  "This is Blue Dart. Your parcel is held at customs. Pay Rs 499 clearance fee.";
const DELIVERY_SECOND = "No link. Pay to this UPI: bd.customs@ybl.";

/** Full Appendix-A1 scammer script (scammer turns only). */
const A1 = [
  DIGITAL_ARREST_OPEN,
  DIGITAL_ARREST_SECOND,
  "Do not tell anyone. This is confidential. Stay on the call. Your Aadhaar is linked to money laundering.",
  "Case CBI/2026/8842. Transfer Rs 2,00,000 to a safe account. It is refundable.",
  "No bank. Use this UPI: cbi.safe@ybl. Send now or we issue a warrant.",
  "cbi.safe@ybl. Do it now.",
];

describe("playbook archetypes (Appendix A openings)", () => {
  it("classifies the digital-arrest opening", () => {
    const a = analyze(convo(DIGITAL_ARREST_OPEN, DIGITAL_ARREST_SECOND));
    expect(a.archetype).toBe("digital_arrest");
  });

  it("classifies the KYC-block opening", () => {
    const a = analyze(convo(KYC_OPEN, KYC_SECOND));
    expect(a.archetype).toBe("kyc_block");
  });

  it("classifies the voice-clone opening", () => {
    const a = analyze(convo(CLONE_OPEN, CLONE_SECOND));
    expect(a.archetype).toBe("voice_clone");
  });

  it("classifies the delivery-fee opening", () => {
    const a = analyze(convo(DELIVERY_OPEN, DELIVERY_SECOND));
    expect(a.archetype).toBe("delivery_fee");
  });
});

describe("playbook stages (A1 script)", () => {
  it("progresses authority -> payment over the A1 script", () => {
    const analyses = A1.map((_, i) =>
      analyze(convo(...A1.slice(0, i + 1)), { now: T0 + i * 60_000 }),
    );
    const first = analyses[0];
    const last = analyses[analyses.length - 1];
    expect(first?.stage).toBe("authority");
    expect(last?.stage).toBe("payment");
    // Stages must be visited in non-decreasing order and span the whole arc.
    const order = [
      "contact",
      "authority",
      "case",
      "fear",
      "isolation",
      "urgency",
      "extraction",
      "payment",
    ];
    const stages = last?.stages ?? [];
    // The engine may record the starting "contact" stage; the scam arc
    // itself must run authority -> ... -> payment in order.
    expect(["contact", "authority"]).toContain(stages[0]);
    expect(stages).toContain("authority");
    expect(stages[stages.length - 1]).toBe("payment");
    const idx = stages.map((s) => order.indexOf(s));
    const sorted = [...idx].sort((a, b) => a - b);
    expect(idx).toEqual(sorted);
  });

  it("always produces a non-empty prediction", () => {
    for (let i = 1; i <= A1.length; i += 1) {
      const a = analyze(convo(...A1.slice(0, i)));
      expect(a.prediction.length).toBeGreaterThan(0);
    }
  });

  it("returns unknown for a benign delivery line", () => {
    const a = analyze(convo("Hi, your pizza is delivered."));
    expect(a.archetype).toBe("unknown");
  });

  it("ends the full digital-arrest run only after the UPI is captured", () => {
    const analyses = A1.map((_, i) =>
      analyze(convo(...A1.slice(0, i + 1)), { now: T0 + i * 60_000 }),
    );
    // No prefix before the UPI line (index 4) may end the call.
    for (let i = 0; i < 4; i += 1) {
      expect(analyses[i]?.shouldEnd).toBe(false);
    }
    const last = analyses[analyses.length - 1];
    expect(last?.shouldEnd).toBe(true);
    expect(last?.entities).toContainEqual(
      expect.objectContaining({ kind: "upi", value: "cbi.safe@ybl" }),
    );
  });
});
