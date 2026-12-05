import { beforeEach, describe, expect, it } from "vitest";
import { hasSarvam, speakText, transcribeAudio } from "../server/sarvam.js";

beforeEach(() => {
  delete process.env.SARVAM_API_KEY;
});

describe("sarvam voice layer (no key)", () => {
  it("hasSarvam() is false without a key", () => {
    expect(hasSarvam()).toBe(false);
  });

  it("transcribeAudio rejects without a key", async () => {
    // Tolerant of the lane's exact parameter list: any call without a key
    // must reject rather than touch the network.
    const fn = transcribeAudio as unknown as (
      ...args: unknown[]
    ) => Promise<unknown>;
    await expect(fn(new Uint8Array([1, 2, 3]), "audio/webm")).rejects.toThrow();
  });

  it("speakText rejects without a key", async () => {
    const fn = speakText as unknown as (...args: unknown[]) => Promise<unknown>;
    await expect(fn("Hello? Who is this, please?")).rejects.toThrow();
  });
});
