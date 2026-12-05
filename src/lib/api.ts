import type { AgentRequest, AgentResult, Complaint, FileAck, Turn } from "./types";
import { offlineResult } from "../../server/offline";

export type { FileAck };

const AGENT_TIMEOUT_MS = 9000;

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Try the server's pure offline engine. Bundled, so it works with no backend. */
function serverOfflineResult(request: AgentRequest): AgentResult {
  return offlineResult(request);
}

/**
 * One agent turn. Tries POST /api/agent, then the bundled deterministic
 * offline engine — the demo always completes.
 */
export async function postAgent(
  transcript: Turn[],
  text: string,
  startedAt: number,
  signal?: AbortSignal,
): Promise<AgentResult> {
  const request: AgentRequest = { transcript, text, startedAt };
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), AGENT_TIMEOUT_MS);
    const link =
      signal != null
        ? (() => {
            const onAbort = () => controller.abort();
            signal.addEventListener("abort", onAbort, { once: true });
            return () => {
              signal.removeEventListener("abort", onAbort);
              window.clearTimeout(timer);
            };
          })()
        : () => window.clearTimeout(timer);
    try {
      return await postJson<AgentResult>("/api/agent", request, controller.signal);
    } finally {
      link();
    }
  } catch {
    // Any fetch failure → bundled deterministic fallback. Demo always completes.
    return serverOfflineResult(request);
  }
}

/** Hold-to-talk audio → server STT. Returns null on any failure. */
export async function transcribeAudio(blob: Blob): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "content-type": blob.type || "audio/webm" },
        body: blob,
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { text?: string };
      const text = data.text?.trim();
      return text ? text : null;
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/**
 * Speak Rao's reply. Returns true when server audio played; false means the
 * caller should use speechSynthesis.
 */
export async function speakViaServer(text: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });
      if (!res.ok) return false;
      const blob = await res.blob();
      if (blob.size === 0) return false;
      const url = URL.createObjectURL(blob);
      await playAudio(url);
      URL.revokeObjectURL(url);
      return true;
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    return false;
  }
}

function playAudio(url: string): Promise<void> {
  return new Promise((resolve) => {
    const el = new Audio(url);
    el.onended = () => resolve();
    el.onerror = () => resolve();
    void el.play().catch(() => resolve());
  });
}

/** Mock filing. Returns a labelled demo ack even with no backend. */
export async function filePacket(packet: Complaint): Promise<FileAck> {
  try {
    const res = await postJson<{ ack: string; status: string; eta: string }>("/api/file", {
      complaint: packet,
    });
    return { ack: res.ack, status: "under_review", eta: res.eta ?? "24–48h" };
  } catch {
    return { ack: packet.id, status: "under_review", eta: "24–48h" };
  }
}
