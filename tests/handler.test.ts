import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleAgent, handleSpeak } from "../server/handler.js";

const AGENT_URL = "http://localhost/api/agent";
const SPEAK_URL = "http://localhost/api/speak";

function postJson(url: string, body: unknown, contentType = "application/json") {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": contentType },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const VALID_BODY = {
  transcript: [],
  text: "This is Inspector Sharma from CBI Mumbai. You are under digital arrest for a parcel with MDMA.",
};

beforeEach(() => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.SARVAM_API_KEY;
  vi.stubGlobal(
    "fetch",
    () => Promise.reject(new Error("network disabled in tests")) as Promise<Response>,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("handler policy chain", () => {
  it("rejects GET with 405", async () => {
    const res = await handleAgent(new Request(AGENT_URL));
    expect(res.status).toBe(405);
  });

  it("rejects a non-JSON content-type with 415", async () => {
    const res = await handleAgent(postJson(AGENT_URL, "hello", "text/plain"));
    expect(res.status).toBe(415);
  });

  it("rejects an oversized body with 413", async () => {
    const res = await handleAgent(
      postJson(AGENT_URL, { transcript: [], text: "x".repeat(5000) }),
    );
    expect(res.status).toBe(413);
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await handleAgent(postJson(AGENT_URL, "{not json"));
    expect(res.status).toBe(400);
  });

  it("accepts a valid digital-arrest turn with request id and no-store", async () => {
    const res = await handleAgent(postJson(AGENT_URL, VALID_BODY));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(res.headers.get("cache-control") ?? "").toContain("no-store");
    const body = (await res.json()) as unknown as { reply?: unknown };
    expect(typeof body.reply).toBe("string");
  });

  it("returns 503 from speak without a Sarvam key", async () => {
    const res = await handleSpeak(
      postJson(SPEAK_URL, { text: "Hello? Who is this, please?" }),
    );
    expect(res.status).toBe(503);
  });
});
