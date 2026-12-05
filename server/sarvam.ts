/**
 * Rao's voice layer: Sarvam Saaras v4 speech-to-text and Bulbul v4-flash
 * text-to-speech. Server-only — the API key never leaves the server.
 *
 * Every failure (no key, quota, timeout) throws, and the handler converts
 * that to 503 so the browser falls back to Web Speech / speechSynthesis.
 */

import { SarvamAIClient } from "sarvamai";
import type { SarvamAI } from "sarvamai";

/** Scam-domain vocabulary that biases Saaras v4 recognition. */
const KEYTERMS = [
  "CBI",
  "Aadhaar",
  "UPI",
  "AnyDesk",
  "MDMA",
  "FedEx",
  "TRAI",
  "customs",
  "warrant",
  "digital arrest",
  "OTP",
  "KYC",
];

const STT_TIMEOUT_MS = 8000;
const TTS_TIMEOUT_MS = 6000;

export function hasSarvam(): boolean {
  return (process.env.SARVAM_API_KEY ?? "").length > 0;
}

function client(): SarvamAIClient | null {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return null;
  return new SarvamAIClient({ apiSubscriptionKey: key });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error("sarvam_timeout")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

/** Transcribe a short voice turn (MediaRecorder webm, <=25 s) to text. */
export async function transcribeAudio(audio: Buffer, mime: string): Promise<string> {
  const sarvam = client();
  if (!sarvam) throw new Error("no_sarvam_key");
  const file = new File([new Uint8Array(audio)], "turn.webm", {
    type: mime || "audio/webm",
  });
  const res = await withTimeout(
    sarvam.speechToText.transcribe({
      file,
      model: "saaras:v4",
      mode: "transcribe",
      language_code: "en-IN",
      keyterms: KEYTERMS,
    }),
    STT_TIMEOUT_MS,
  );
  const text = res.transcript.trim();
  if (!text) throw new Error("empty_transcript");
  return text;
}

/** Speak Rao's reply. Returns raw audio bytes (WAV) plus content type. */
export async function speakText(text: string): Promise<{ audio: Buffer; contentType: string }> {
  const sarvam = client();
  if (!sarvam) throw new Error("no_sarvam_key");
  const res = await withTimeout(
    sarvam.textToSpeech.convert({
      text,
      language_code: "en-IN",
      model: "bulbul:v4-flash",
      speaker: (process.env.SARVAM_TTS_SPEAKER ??
        "shubh_enhi_ads") as SarvamAI.TextToSpeechSpeaker,
      pace: 0.85, // slower = older, confused Rao
      pitch: -0.15,
    }),
    TTS_TIMEOUT_MS,
  );
  const first = res.audios[0];
  if (!first) throw new Error("empty_audio");
  return { audio: Buffer.from(first, "base64"), contentType: "audio/wav" };
}
