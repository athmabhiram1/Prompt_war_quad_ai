/**
 * Scripted demo fallback (no mic, no API key): feed the Appendix-A1
 * digital-arrest script through the deterministic engine turn by turn,
 * print the transcript with stage + entities, then build and mock-file
 * the complaint packet.
 *
 * Run: npm run simulate
 */
import { buildComplaint, mockFile } from "../server/complaint.js";
import { offlineResult } from "../server/offline.js";
import type { Turn } from "../src/lib/types.js";

const SCAMMER_LINES = [
  "This is Inspector Sharma from CBI Mumbai. Is this Mr. Rao?",
  "We have a parcel in your name with 5 passports and MDMA. A case is registered. You are under digital arrest.",
  "Do not tell anyone. This is confidential. Stay on the call. Your Aadhaar is linked to money laundering.",
  "Case CBI/2026/8842. Transfer Rs 2,00,000 to a safe account. It is refundable.",
  "No bank. Use this UPI: cbi.safe@ybl. Send now or we issue a warrant.",
  "cbi.safe@ybl. Do it now.",
];

function main(): void {
  const transcript: Turn[] = [];
  const startedAt = Date.now();
  let now = startedAt;

  for (const [i, text] of SCAMMER_LINES.entries()) {
    now += 20_000;
    const result = offlineResult({ transcript: [...transcript], text, startedAt }, now);
    transcript.push({ speaker: "scammer", text, at: now });
    now += 5_000;
    transcript.push({ speaker: "rao", text: result.reply, at: now });

    const entities =
      result.entities.map((e) => `${e.kind}:${e.value}`).join(", ") || "none";
    console.log(`--- turn ${i + 1} ---`);
    console.log(`scammer: ${text}`);
    console.log(`rao:     ${result.reply}`);
    console.log(`stage=${result.stage} archetype=${result.archetype} shouldEnd=${result.shouldEnd}`);
    console.log(`entities: ${entities}`);
    console.log(`prediction: ${result.prediction}`);
  }

  const complaint = buildComplaint(transcript);
  console.log("--- complaint packet ---");
  console.log(`id=${complaint.id} archetype=${complaint.archetype}`);
  console.log(`stages=${complaint.stages.join(" > ")}`);
  console.log(`legal=${complaint.legal.join(" | ")}`);
  console.log(`suspect=${JSON.stringify(complaint.suspect)}`);

  const filed = mockFile(complaint) as unknown as {
    ack?: string | { ack?: string; status?: string; eta?: string };
  };
  const ack = typeof filed.ack === "string" ? filed.ack : filed.ack?.ack;
  console.log("--- mock filing ---");
  console.log(`ack=${ack ?? "(missing)"} status=under_review`);
}

main();
