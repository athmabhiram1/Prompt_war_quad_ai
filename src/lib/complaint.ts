import type { Complaint, Turn } from "./types";
import { buildComplaint } from "../../server/complaint";

export interface ComplaintMeta {
  startedAt?: number;
  endedAt?: number;
  caller?: string;
  complainant?: Complaint["complainant"];
}

/**
 * Contract-compatible packet builder: buildComplaint(transcript, meta?).
 * Delegates to server/complaint.ts (single source of truth, bundled).
 */
export async function buildComplaintPacket(
  transcript: Turn[],
  meta: ComplaintMeta = {},
): Promise<Complaint> {
  const { endedAt, ...rest } = meta;
  return buildComplaint(transcript, {
    ...rest,
    durationSec:
      meta.startedAt != null && endedAt != null
        ? Math.max(0, Math.round((endedAt - meta.startedAt) / 1000))
        : undefined,
  });
}

/** Short 3-line summary used for the WhatsApp family alert. */
export function familyAlertText(packet: Complaint): string {
  const lines = [
    "Bouncer handled a suspicious call for me just now.",
    `It matches a known scam pattern (${packet.archetype.replace(/_/g, " ")}). No money was sent.`,
    `Draft complaint ${packet.id} is ready — call 1930 if you get a similar call.`,
  ];
  return lines.join("\n");
}
