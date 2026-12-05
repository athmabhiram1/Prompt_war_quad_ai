import { useEffect, useRef, useState } from "react";
import type { CallState } from "../hooks/useCall";
import { formatElapsed } from "../hooks/useCall";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { transcribeAudio } from "../lib/api";
import { DEMO_SCRIPTS } from "../lib/demoScripts";
import { EntityCards } from "./EntityCards";
import { PredictionCard } from "./PredictionCard";
import { StageStepper } from "./StageStepper";
import { Transcript } from "./Transcript";

interface Props {
  call: CallState;
  onEndCall: () => void; // → complaint packet
  onHangUp: () => void; // → landing
}

const MAX_RECORD_MS = 25000;

export function CallScreen({ call, onEndCall, onHangUp }: Props) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimer = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const recognition = useSpeechRecognition();

  const { phase, result } = call;
  const thinking = phase === "thinking";

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [call.transcript.length, thinking]);

  useEffect(
    () => () => {
      if (recordTimer.current) window.clearTimeout(recordTimer.current);
      try {
        mediaRef.current?.stream.getTracks().forEach((t) => t.stop());
      } catch {
        /* noop */
      }
    },
    [],
  );

  async function submitText() {
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    setSending(true);
    try {
      await call.sendScammerLine(text);
    } finally {
      setSending(false);
    }
  }

  async function handleVoiceResult(text: string | null) {
    call.setVoiceState("idle");
    if (text && text.trim()) {
      setSending(true);
      try {
        await call.sendScammerLine(text.trim());
      } finally {
        setSending(false);
      }
    } else {
      setVoiceError("Could not hear that. Type the line instead — the demo continues.");
    }
  }

  async function fallbackToRecognition() {
    call.setVoiceState("speech");
    const heard = await recognition.listenOnce();
    await handleVoiceResult(heard);
  }

  async function stopRecording() {
    const rec = mediaRef.current;
    if (!rec || rec.state === "inactive") return;
    if (recordTimer.current) window.clearTimeout(recordTimer.current);
    call.setVoiceState("transcribing");
    const done = new Promise<Blob>((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        try {
          rec.stream.getTracks().forEach((t) => t.stop());
        } catch {
          /* noop */
        }
        resolve(blob);
      };
    });
    rec.stop();
    const blob = await done;
    const text = await transcribeAudio(blob);
    if (text) {
      await handleVoiceResult(text);
    } else {
      // Server STT failed → Web Speech fallback.
      await fallbackToRecognition();
    }
  }

  async function startRecording() {
    setVoiceError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      await fallbackToRecognition();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      mediaRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.start();
      call.setVoiceState("recording");
      recordTimer.current = window.setTimeout(() => {
        void stopRecording();
      }, MAX_RECORD_MS);
    } catch {
      await fallbackToRecognition();
    }
  }

  const recording = call.voiceState === "recording";
  const busy = sending || thinking;

  return (
    <div className="min-h-screen bg-ink-950 text-white">
      <a
        href="#scammer-input"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-saffron-500 focus:px-4 focus:py-3 focus:font-bold focus:text-ink-950"
      >
        Skip to scammer input
      </a>

      {/* Call header */}
      <header className="border-b border-white/10 bg-ink-900/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4 sm:px-6">
          <div aria-hidden="true" className="relative flex h-14 w-14 items-center justify-center rounded-full bg-ink-800 text-2xl font-black text-saffron-400">
            ?
            <span className="live-dot absolute -top-1 -right-1 h-4 w-4 rounded-full bg-alarm-600 ring-4 ring-ink-950" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold tracking-widest text-alarm-600 uppercase">
              <span className="inline-flex items-center gap-2 rounded-full bg-alarm-600/15 px-3 py-1 text-alarm-600">
                <span className="live-dot inline-block h-2 w-2 rounded-full bg-alarm-600" />
                Live · Bouncer is on the call
              </span>
            </p>
            <h1 className="mt-1 truncate font-display text-2xl font-black">
              Unknown number <span className="text-ink-300">+91 98••• ••210</span>
            </h1>
          </div>
          <div className="text-right" aria-label="Time wasted">
            <p className="text-xs font-bold tracking-widest text-ink-300 uppercase">
              Scammer's time wasted
            </p>
            <p
              className="font-mono text-4xl font-black text-saffron-400 tabular-nums"
              role="timer"
              aria-label={`${Math.floor(call.elapsedSec / 60)} minutes ${call.elapsedSec % 60} seconds wasted`}
            >
              {formatElapsed(call.elapsedSec)}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Left: transcript + input */}
        <div className="flex min-h-[60vh] flex-col gap-4">
          <Transcript transcript={call.transcript} thinking={thinking} />
          <div ref={transcriptEndRef} aria-hidden="true" />

          {phase === "wrapup" || phase === "ended" ? (
            <section
              aria-labelledby="wrapup-heading"
              className="rounded-2xl border-2 border-leaf-600 bg-leaf-600/10 p-5"
            >
              <h2 id="wrapup-heading" className="font-display text-2xl font-black text-white">
                {phase === "wrapup" ? "Gotcha. Rao ended the call." : "Call ended."}
              </h2>
              <p className="mt-2 text-ink-300">
                {result ? (
                  <>“{result.reply}” The evidence is on the right — file it in one tap.</>
                ) : (
                  <>No scammer lines were recorded. You can still run a scripted demo.</>
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onEndCall}
                  className="min-h-[3rem] rounded-xl bg-saffron-500 px-6 py-3 text-lg font-black text-ink-950 transition hover:bg-saffron-400"
                >
                  End call &amp; file complaint
                </button>
                <button
                  type="button"
                  onClick={onHangUp}
                  className="min-h-[3rem] rounded-xl border border-white/25 px-6 py-3 text-lg font-bold text-white transition hover:bg-white/10"
                >
                  Back to home
                </button>
              </div>
            </section>
          ) : (
            <section aria-labelledby="scammer-input" className="rounded-2xl border border-white/10 bg-ink-900 p-4 sm:p-5">
              <h2 id="scammer-input" className="mb-1 text-lg font-black">
                Type what the scammer said
              </h2>
              <p className="mb-3 text-[0.95rem] text-ink-300">
                You play the scammer. Bouncer answers as Rao. No microphone needed.
              </p>
              {call.error && (
                <p role="alert" className="mb-3 rounded-lg bg-alarm-600/20 px-3 py-2 text-alarm-600">
                  {call.error}
                </p>
              )}
              {voiceError && (
                <p role="alert" className="mb-3 rounded-lg bg-alarm-600/20 px-3 py-2 text-alarm-600">
                  {voiceError}
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitText();
                }}
                className="flex flex-col gap-3"
              >
                <label htmlFor="scammer-line" className="sr-only">
                  The scammer's line
                </label>
                <textarea
                  id="scammer-line"
                  rows={2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="e.g. This is CBI Mumbai. A parcel in your name has drugs."
                  className="min-h-[3.5rem] w-full rounded-xl border border-white/20 bg-black/40 p-3 text-lg text-white placeholder:text-ink-500"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={busy || !draft.trim()}
                    className="min-h-[3rem] flex-1 rounded-xl bg-saffron-500 px-6 py-3 text-lg font-black text-ink-950 transition hover:bg-saffron-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {thinking ? "Rao is answering…" : "Send as scammer"}
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => void startRecording()}
                    onMouseUp={() => void stopRecording()}
                    onMouseLeave={() => {
                      if (recording) void stopRecording();
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      void startRecording();
                    }}
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      void stopRecording();
                    }}
                    aria-pressed={recording}
                    aria-label={
                      recording
                        ? "Release to stop recording the scammer's voice"
                        : "Hold to talk: record the scammer's voice"
                    }
                    className={[
                      "min-h-[3rem] min-w-[3rem] rounded-xl border-2 px-5 py-3 text-lg font-black transition",
                      recording
                        ? "border-alarm-600 bg-alarm-600 text-white"
                        : "border-saffron-500 text-saffron-400 hover:bg-saffron-500/10",
                    ].join(" ")}
                  >
                    {recording
                      ? "● Release to send"
                      : call.voiceState === "transcribing" || call.voiceState === "speech"
                        ? "Listening…"
                        : "Hold to talk"}
                  </button>
                </div>
              </form>

              {/* Simulate mode */}
              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold tracking-widest text-ink-300 uppercase">
                    Rehearsal mode · no mic, no key
                  </h3>
                  {call.simulateOn && (
                    <button
                      type="button"
                      onClick={call.stopSimulation}
                      className="min-h-[2.75rem] rounded-lg border border-white/25 px-4 py-2 text-sm font-bold hover:bg-white/10"
                    >
                      Stop auto-play
                    </button>
                  )}
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {DEMO_SCRIPTS.map((script) => (
                    <button
                      key={script.id}
                      type="button"
                      onClick={() => call.playScriptedDemo(script.id)}
                      aria-pressed={call.simulateOn}
                      className="min-h-[3rem] rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:border-saffron-500/60 hover:bg-saffron-500/10"
                    >
                      <span className="block font-bold text-white">
                        Play scripted demo: {script.title}
                      </span>
                      <span className="block text-sm text-ink-300">
                        {script.scammerLines.length} scammer lines · {script.minutes}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onEndCall}
                  className="min-h-[3rem] rounded-xl border border-white/25 px-6 py-3 text-lg font-bold text-white transition hover:bg-white/10"
                >
                  End call &amp; file complaint
                </button>
                <button
                  type="button"
                  onClick={onHangUp}
                  className="min-h-[3rem] rounded-xl px-4 py-3 font-bold text-ink-300 transition hover:text-white"
                >
                  Hang up
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right: dashboard rail */}
        <div className="flex flex-col gap-5">
          <StageStepper current={result?.stage ?? null} reached={result?.stages ?? []} />
          <PredictionCard result={result} />
          <EntityCards entities={result?.entities ?? []} />
          <section
            aria-label="Call status"
            className="rounded-2xl border border-white/10 bg-ink-900 p-5 text-[0.95rem] text-ink-300"
          >
            <p>
              Caller hears <strong className="text-white">Rao, 68</strong>, a hard-of-hearing
              retired teacher. The caller never speaks to you.
            </p>
            <p className="mt-2">
              {result
                ? `This matches a known scam pattern (${result.archetype.replace(/_/g, " ")}).`
                : "No known pattern yet — still be careful."}{" "}
              Bouncer records every word as evidence.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
