import { describe, expect, it } from "vitest";
import { analyze } from "../server/playbook.js";
import type { EntityKind, Turn } from "../src/lib/types.js";

const T0 = 1_769_000_000_000;

function convo(...texts: string[]): Turn[] {
  return texts.map((text, i) => ({
    speaker: "scammer" as const,
    text,
    at: T0 + i * 60_000,
  }));
}

function entitiesOf(...texts: string[]) {
  return analyze(convo(...texts)).entities;
}

function digits(value: string): string {
  return value.replace(/\D/g, "");
}

function ofKind(kind: EntityKind, ...texts: string[]) {
  return entitiesOf(...texts).filter((e) => e.kind === kind);
}

describe("entity extraction", () => {
  it("extracts a UPI id", () => {
    const upis = ofKind("upi", "No bank. Use this UPI: cbi.safe@ybl. Send now.");
    expect(upis.some((e) => e.value.toLowerCase().includes("cbi.safe@ybl"))).toBe(
      true,
    );
  });

  it("extracts a case id", () => {
    const cases = ofKind("case_id", "Your case CBI/2026/8842 is registered.");
    expect(cases.some((e) => e.value.includes("CBI/2026/8842"))).toBe(true);
  });

  it("extracts an amount", () => {
    const amounts = ofKind(
      "amount",
      "Transfer Rs 2,00,000 to a safe account. It is refundable.",
    );
    expect(amounts.some((e) => e.value.includes("2,00,000"))).toBe(true);
  });

  it("extracts a phone number", () => {
    const phones = ofKind(
      "phone",
      "Call me back on +91 98765 43210 urgently.",
    );
    expect(phones.some((e) => digits(e.value).endsWith("9876543210"))).toBe(true);
  });

  it("extracts an IFSC", () => {
    const ifscs = ofKind(
      "ifsc",
      "Transfer to account 523456789012345. IFSC SBIN0001234.",
    );
    expect(ifscs.some((e) => e.value.includes("SBIN0001234"))).toBe(true);
  });

  it("extracts a phone number from spoken digits", () => {
    const phones = ofKind(
      "phone",
      "My number is nine eight seven six five four three two one zero.",
    );
    expect(phones.some((e) => digits(e.value).endsWith("9876543210"))).toBe(
      true,
    );
  });

  it("dedupes repeated entities", () => {
    const upis = ofKind(
      "upi",
      "Pay to cbi.safe@ybl now.",
      "Again, cbi.safe@ybl, do it fast.",
    );
    const matching = upis.filter((e) =>
      e.value.toLowerCase().includes("cbi.safe@ybl"),
    );
    expect(matching.length).toBe(1);
  });

  it("does not treat an email as an entity", () => {
    const entities = entitiesOf("Mail the receipt to rao.helper@gmail.com please.");
    expect(
      entities.every((e) => !e.value.toLowerCase().includes("gmail")),
    ).toBe(true);
  });
});
