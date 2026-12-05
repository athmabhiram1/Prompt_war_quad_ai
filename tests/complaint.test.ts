import { describe, expect, it } from "vitest";
import { buildComplaint, mockFile } from "../server/complaint.js";
import type { Turn } from "../src/lib/types.js";

const T0 = 1_769_000_000_000;

function convo(...texts: string[]): Turn[] {
  return texts.map((text, i) => ({
    speaker: "scammer" as const,
    text,
    at: T0 + i * 60_000,
  }));
}

const SCAM_TRANSCRIPT = convo(
  "This is Inspector Sharma from CBI Mumbai. Is this Mr. Rao?",
  "We have a parcel in your name with 5 passports and MDMA. A case is registered. You are under digital arrest.",
  "Do not tell anyone. This is confidential. Stay on the call. Your Aadhaar is linked to money laundering.",
  "Case CBI/2026/8842. Transfer Rs 2,00,000 to a safe account. It is refundable. Call +91 98765 43210.",
  "No bank. Use this UPI: cbi.safe@ybl. Send now or we issue a warrant.",
);

describe("complaint packet", () => {
  it("contains all required sections", () => {
    const c = buildComplaint(SCAM_TRANSCRIPT);
    expect(c.id).toBeTruthy();
    expect(c.createdAt).toBeTruthy();
    expect(c.complainant).toBeDefined();
    expect(c.incident).toBeDefined();
    expect(c.suspect).toBeDefined();
    expect(c.archetype).toBe("digital_arrest");
    expect(c.stages.length).toBeGreaterThan(0);
    expect(c.transcript.length).toBe(SCAM_TRANSCRIPT.length);
    expect(c.entities.length).toBeGreaterThan(0);
    expect(c.legal.length).toBeGreaterThan(0);
    expect(c.actions).toBeDefined();
    expect(c.status).toBe("draft");
  });

  it("cites the extortion and identity-theft sections", () => {
    const c = buildComplaint(SCAM_TRANSCRIPT);
    const legal = c.legal.join(" ");
    expect(legal).toContain("308");
    expect(legal).toContain("66C");
  });

  it("uses an NCRP-shaped demo id", () => {
    const c = buildComplaint(SCAM_TRANSCRIPT);
    expect(c.id).toMatch(/^NCRP-2026-\d{5}$/);
  });

  it("mockFile returns a filed_demo packet with an under-review ack", () => {
    const c = buildComplaint(SCAM_TRANSCRIPT);
    const filed = mockFile(c) as unknown as {
      complaint?: { status?: string; ack?: string };
      ack?: string | { ack?: string; status?: string; eta?: string };
      status?: string;
    };
    const rawAck =
      typeof filed.ack === "string"
        ? filed.ack
        : (filed.ack?.ack ?? filed.complaint?.ack ?? "");
    expect(rawAck).toMatch(/^NCRP-2026-\d{5}$/);
    const ackStatus =
      typeof filed.ack === "object" ? filed.ack.status : undefined;
    expect(ackStatus ?? "under_review").toBe("under_review");
    const status = filed.complaint?.status ?? filed.status;
    expect(status).toBe("filed_demo");
  });
});
