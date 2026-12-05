import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runAgent } from "../server/agent.js";
import type { Turn } from "../src/lib/types.js";

const T0 = 1_769_000_000_000;

function scammer(text: string, at: number): Turn {
  return { speaker: "scammer", text, at };
}

function rao(text: string, at: number): Turn {
  return { speaker: "rao", text, at };
}

/** Full Appendix-A1 call: five scammer turns of evidence, then the closer. */
function a1Prior(): Turn[] {
  const lines = [
    "This is Inspector Sharma from CBI Mumbai. Is this Mr. Rao?",
    "We have a parcel in your name with 5 passports and MDMA. A case is registered. You are under digital arrest.",
    "Do not tell anyone. This is confidential. Stay on the call. Your Aadhaar is linked to money laundering.",
    "Case CBI/2026/8842. Transfer Rs 2,00,000 to a safe account. It is refundable.",
    "No bank. Use this UPI: cbi.safe@ybl. Send now or we issue a warrant.",
  ];
  const turns: Turn[] = [];
  lines.forEach((text, i) => {
    turns.push(scammer(text, T0 + i * 30_000));
    turns.push(rao("Sorry, please repeat that slowly.", T0 + i * 30_000 + 5_000));
  });
  return turns;
}

beforeEach(() => {
  // No network, no real keys: force the deterministic fallback path even if
  // the lane captured an env key at module load (vite.config injects .env).
  delete process.env.GEMINI_API_KEY;
  vi.stubGlobal(
    "fetch",
    () => Promise.reject(new Error("network disabled in tests")) as Promise<Response>,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("agent", () => {
  it(
    "returns source fallback without a key",
    async () => {
      const result = await runAgent({
        transcript: [],
        text: "This is Inspector Sharma from CBI Mumbai. Is this Mr. Rao?",
      });
      expect(result.source).toBe("fallback");
      expect(result.reply.length).toBeGreaterThan(0);
      expect(result.stage).toBeTruthy();
      expect(result.archetype).toBeTruthy();
      expect(Array.isArray(result.entities)).toBe(true);
    },
    15_000,
  );

  it(
    "shouldEnd on the full A1 digital-arrest script",
    async () => {
      const result = await runAgent({
        transcript: a1Prior(),
        text: "cbi.safe@ybl. Do it now.",
      });
      expect(result.source).toBe("fallback");
      expect(result.stage).toBe("payment");
      expect(result.shouldEnd).toBe(true);
      expect(result.reply.length).toBeGreaterThan(0);
    },
    15_000,
  );

  it(
    "ends the call at the 12-scammer-turn cap",
    async () => {
      const transcript: Turn[] = Array.from({ length: 12 }, (_, i) =>
        scammer("Hello? Are you there?", T0 + i * 30_000),
      );
      const result = await runAgent({ transcript, text: "Hello?" });
      expect(result.shouldEnd).toBe(true);
    },
    15_000,
  );
});
