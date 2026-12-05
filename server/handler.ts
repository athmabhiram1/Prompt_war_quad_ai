/**
 * Policy chain for the API routes: method → origin → content-type → size →
 * JSON/Zod → rate limit → handler. Every response carries Cache-Control:
 * no-store and X-Request-Id; the 500 body is a generic {error:"internal"}
 * that never leaks upstream messages.
 */

import { z } from "zod";
import type { AgentResult, Complaint } from "../src/lib/types.js";
import { LIMITS } from "../src/lib/types.js";
import { runAgent } from "./agent.js";
import { mockFile } from "./complaint.js";
import { rateLimited } from "./rateLimit.js";
import { hasSarvam, speakText, transcribeAudio } from "./sarvam.js";

const JSON_BODY_MAX = 4 * 1024;
const AUDIO_BODY_MAX = 2 * 1024 * 1024;

const TurnSchema = z.object({
  speaker: z.enum(["scammer", "rao"]),
  text: z.string().min(1).max(LIMITS.maxTextChars),
  at: z.number(),
});

const AgentRequestSchema = z.object({
  transcript: z.array(TurnSchema).max(LIMITS.maxTurns),
  text: z.string().min(1).max(LIMITS.maxTextChars),
  startedAt: z.number().optional(),
});

const SpeakSchema = z.object({ text: z.string().min(1).max(500) });

/** Minimal complaint shape: enough to file a demo ack, nothing more. */
const Complaintish = z
  .object({ id: z.string().min(1), transcript: z.array(z.unknown()) })
  .catchall(z.unknown());

function limitPerMin(): number {
  const raw = Number(process.env.RATE_LIMIT_PER_MIN ?? "60");
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 60;
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return "local";
}

function isCrossOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const url = new URL(req.url);
    const host = (
      req.headers.get("x-forwarded-host") ??
      req.headers.get("host") ??
      url.host
    ).toLowerCase();
    return originHost !== host;
  } catch {
    return true;
  }
}

function respond(status: number, body: BodyInit | null, requestId: string, contentType: string): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": contentType,
      "cache-control": "no-store",
      "x-request-id": requestId,
    },
  });
}

function json(status: number, data: unknown, requestId: string): Response {
  return respond(status, JSON.stringify(data), requestId, "application/json");
}

function err(status: number, error: string, requestId: string): Response {
  return json(status, { error, requestId }, requestId);
}

/** Policy prelude shared by every route. Returns an error Response or null. */
function prelude(req: Request, requestId: string): Response | null {
  if (req.method !== "POST") return err(405, "method_not_allowed", requestId);
  if (isCrossOrigin(req)) return err(403, "forbidden", requestId);
  return null;
}

function requireJsonContent(req: Request, requestId: string): Response | null {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().includes("application/json")) {
    return err(415, "unsupported_media_type", requestId);
  }
  return null;
}

async function readBody(
  req: Request,
  max: number,
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false }> {
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > max) return { ok: false };
  return { ok: true, bytes };
}

function checkRateLimit(req: Request, requestId: string): Response | null {
  if (rateLimited(clientIp(req), limitPerMin())) {
    return err(429, "rate_limited", requestId);
  }
  return null;
}

/** POST /api/agent — one scammer line in, full AgentResult out. */
export async function handleAgent(req: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  try {
    const blocked = prelude(req, requestId) ?? requireJsonContent(req, requestId);
    if (blocked) return blocked;
    const body = await readBody(req, JSON_BODY_MAX);
    if (!body.ok) return err(413, "payload_too_large", requestId);
    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(body.bytes));
    } catch {
      return err(400, "bad_request", requestId);
    }
    const parsed = AgentRequestSchema.safeParse(data);
    if (!parsed.success) return err(400, "bad_request", requestId);
    const limited = checkRateLimit(req, requestId);
    if (limited) return limited;
    const result: AgentResult = await runAgent(parsed.data);
    return json(200, result, requestId);
  } catch {
    return err(500, "internal", requestId);
  }
}

/**
 * POST /api/file — accept a complaint draft (or {complaint}) and return the
 * labelled-demo filing ack from server/complaint.ts mockFile, so the receipt
 * ack always equals the packet id.
 */
export async function handleFile(req: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  try {
    const blocked = prelude(req, requestId) ?? requireJsonContent(req, requestId);
    if (blocked) return blocked;
    const body = await readBody(req, JSON_BODY_MAX);
    if (!body.ok) return err(413, "payload_too_large", requestId);
    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(body.bytes));
    } catch {
      return err(400, "bad_request", requestId);
    }
    const wrapped =
      typeof data === "object" && data !== null && "complaint" in data
        ? (data as { complaint: unknown }).complaint
        : data;
    const parsed = Complaintish.safeParse(wrapped);
    if (!parsed.success) return err(400, "bad_request", requestId);
    const limited = checkRateLimit(req, requestId);
    if (limited) return limited;
    const { ack } = mockFile(parsed.data as unknown as Complaint);
    return json(200, ack, requestId);
  } catch {
    return err(500, "internal", requestId);
  }
}

/** POST /api/transcribe — raw audio in, {text} out; 503 when voice is down. */
export async function handleTranscribe(req: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  try {
    const blocked = prelude(req, requestId);
    if (blocked) return blocked;
    const ct = req.headers.get("content-type") ?? "";
    if (!ct.toLowerCase().startsWith("audio/")) {
      return err(415, "unsupported_media_type", requestId);
    }
    const body = await readBody(req, AUDIO_BODY_MAX);
    if (!body.ok) return err(413, "payload_too_large", requestId);
    const limited = checkRateLimit(req, requestId);
    if (limited) return limited;
    if (!hasSarvam()) return err(503, "voice_unavailable", requestId);
    try {
      const mime = ct.split(";")[0]?.trim() ?? "audio/webm";
      const text = await transcribeAudio(Buffer.from(body.bytes), mime);
      return json(200, { text }, requestId);
    } catch {
      return err(503, "voice_unavailable", requestId);
    }
  } catch {
    return err(500, "internal", requestId);
  }
}

/** POST /api/speak — {text} in, audio bytes out; 503 when voice is down. */
export async function handleSpeak(req: Request): Promise<Response> {
  const requestId = crypto.randomUUID();
  try {
    const blocked = prelude(req, requestId) ?? requireJsonContent(req, requestId);
    if (blocked) return blocked;
    const body = await readBody(req, JSON_BODY_MAX);
    if (!body.ok) return err(413, "payload_too_large", requestId);
    let data: unknown;
    try {
      data = JSON.parse(new TextDecoder().decode(body.bytes));
    } catch {
      return err(400, "bad_request", requestId);
    }
    const parsed = SpeakSchema.safeParse(data);
    if (!parsed.success || !parsed.data.text.trim()) {
      return err(400, "bad_request", requestId);
    }
    const limited = checkRateLimit(req, requestId);
    if (limited) return limited;
    if (!hasSarvam()) return err(503, "voice_unavailable", requestId);
    try {
      const { audio, contentType } = await speakText(parsed.data.text.trim().slice(0, 500));
      return respond(200, new Uint8Array(audio), requestId, contentType);
    } catch {
      return err(503, "voice_unavailable", requestId);
    }
  } catch {
    return err(500, "internal", requestId);
  }
}
