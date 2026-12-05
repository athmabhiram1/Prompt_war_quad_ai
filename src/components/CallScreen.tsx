import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { CallState } from "../hooks/useCall";
import { formatElapsed } from "../hooks/useCall";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { transcribeAudio } from "../lib/api";
import { DEMO_SCRIPTS } from "../lib/demoScripts";
import { ENTITY_LABELS } from "../lib/types";
import { EntityCards, KEY_KINDS, summarizeEvidence } from "./EntityCards";
import { PredictionCard } from "./PredictionCard";
import { StageStepper } from "./StageStepper";
import { Transcript } from "./Transcript";
import { DEMO_CALLER, EvidenceChip, Icon, btnDanger, btnPrimary, btnSecondary, card, linkText } from "./ui";

interface Props {
  call: CallState;
  onEndCall: () => void;
  onHangUp: () => void;
}

const MAX_RECORD_MS = 25000;
const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeDesktop(cb: () => void): () => void {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CallScreen({ call, onEndCall, onHangUp }: Props) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimer = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const recognition = useSpeechRecognition();
  const desktop = useIsDesktop();

  const { phase, result } = call;
  const thinking = phase === "thinking";
  const finished = phase === "wrapup" || phase === "ended";
  const entities = result?.entities ?? [];

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({
      behavior: reducedMotion() ? "auto" : "smooth",
      block: "nearest",
    });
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
  const voiceBusy = call.voiceState === "transcribing" || call.voiceState === "speech";
  const busy = sending || thinking;

  const elapsedLabel = `${Math.floor(call.elapsedSec / 60)} minutes ${call.elapsedSec % 60} seconds wasted`;

  const errors = (
    <>
      {[call.error, voiceError].map((msg) =>
        msg ? (
          <p
            key={msg}
            role="alert"
            className="mb-3 rounded-[8px] border border-vermilion bg-surface px-3 py-2 text-[0.9375rem] text-ink"
          >
            {msg}
          </p>
        ) : null,
      )}
    </>
  );

  const micButton = (size: "sm" | "lg") => (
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
          : voiceBusy
            ? "Listening"
            : "Hold to talk: record the scammer's voice"
      }
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] border font-semibold transition-colors duration-200 ${
        size === "lg" ? "h-14 w-14" : "h-11 min-w-11"
      } ${recording ? "min-w-0 border-vermilion bg-vermilion px-3 text-surface" : "border-ink/15 bg-surface text-ink hover:border-ink"}`}
    >
      <Icon name="mic" />
      {recording && size === "sm" && <span className="text-[0.875rem]">Release to send</span>}
    </button>
  );

  const inputForm = (size: "sm" | "lg") => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submitText();
      }}
      className="flex items-end gap-2"
    >
      <label htmlFor="scammer-line" className="sr-only">
        Type what the scammer said
      </label>
      {size === "sm" ? (
        <textarea
          id="scammer-line"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type what the scammer said"
          className="min-h-11 min-w-0 flex-1 rounded-[12px] border border-ink/15 bg-surface p-3 text-ink placeholder:text-muted"
        />
      ) : (
        <input
          id="scammer-line"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type what the scammer said"
          className="h-14 min-w-0 flex-1 rounded-[12px] border border-ink/15 bg-surface px-3 text-ink placeholder:text-muted"
        />
      )}
      {micButton(size)}
      <button
        type="submit"
        disabled={busy || !draft.trim()}
        className={`${btnPrimary} ${size === "lg" ? "h-14" : "h-11 min-h-11 px-4 py-2"}`}
      >
        <Icon name="send" />
        <span className={size === "lg" ? "sr-only" : ""}>Send</span>
      </button>
    </form>
  );

  const wrapup = (
    <section aria-labelledby="wrapup-heading" className="rounded-[12px] border-2 border-green bg-surface p-5">
      <h2 id="wrapup-heading" className="font-display text-2xl font-bold text-ink">
        {phase === "wrapup" ? "Rao ended the call." : "Call ended."}
      </h2>
      {result && <p className="mt-2 text-ink">“{result.reply}”</p>}
      <p className="mt-2 text-muted">The evidence is ready. File it in one tap.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={onEndCall} className={btnPrimary}>
          <Icon name="document" />
          File the complaint
        </button>
        <button type="button" onClick={onHangUp} className={btnSecondary}>
          Back to home
        </button>
      </div>
    </section>
  );

  const rehearsal = (
    <section aria-labelledby="rehearsal-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="rehearsal-heading" className="text-[0.875rem] font-semibold text-muted">
          Rehearsal mode · no mic, no key
        </h2>
        {call.simulateOn && (
          <button type="button" onClick={call.stopSimulation} className={`${btnSecondary} min-h-11 px-4 py-2`}>
            Stop auto-play
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {DEMO_SCRIPTS.map((script) => (
          <button
            key={script.id}
            type="button"
            onClick={() => call.playScriptedDemo(script.id)}
            aria-pressed={call.simulateOn}
            className={`${btnSecondary} flex-col items-start gap-0 text-left`}
          >
            <span>Play scripted demo: {script.title}</span>
            <span className="text-[0.8125rem] font-normal text-muted">
              {script.scammerLines.length} scammer lines · {script.minutes}
            </span>
          </button>
        ))}
      </div>
      <div>
        <button type="button" onClick={onHangUp} className={linkText}>
          Hang up
        </button>
      </div>
    </section>
  );

  const timer = (className: string, children: ReactNode) => (
    <p className={className} role="timer" aria-label={elapsedLabel}>
      {children}
    </p>
  );

  const h1 = (
    <h1 tabIndex={-1} className="sr-only outline-none">
      Live call with unknown number
    </h1>
  );

  if (desktop) {
    return (
      <div className="min-h-dvh bg-paper text-ink">
        <header className="sticky top-0 z-30 border-b border-ink/15 bg-paper">
          <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-6">
            <div className="flex min-w-0 items-center gap-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-green px-4 py-2 text-[0.875rem] font-semibold text-surface">
                <Icon name="shield" className="h-4 w-4" />
                {thinking ? "Rao is answering…" : "Rao answering"}
              </span>
              <span className="inline-flex items-center gap-2 text-ink">
                <Icon name="clock" className="h-5 w-5" />
                {timer(
                  "font-display text-2xl font-bold tabular-nums",
                  <>
                    <span className="text-[1rem] font-semibold">Time wasted </span>
                    {formatElapsed(call.elapsedSec)}
                  </>,
                )}
              </span>
              <span className="font-mono text-muted">{DEMO_CALLER}</span>
            </div>
            <button type="button" onClick={onEndCall} className={btnDanger}>
              End call and file complaint
            </button>
          </div>
        </header>

        <main className="mx-auto grid max-w-[1200px] grid-cols-12 gap-6 px-6 pt-10 pb-6">
          {h1}
          <div className="col-span-5 flex flex-col gap-6">
            <section className={`${card} flex flex-col`} aria-labelledby="transcript-heading">
              <div className="flex items-center justify-between border-b border-ink/15 px-5 py-4">
                <h2 id="transcript-heading" className="font-display text-xl font-bold">
                  Live transcript
                </h2>
                <span className="font-mono text-[0.875rem] text-muted">{DEMO_CALLER}</span>
              </div>
              <div tabIndex={0} role="region" aria-label="Live transcript, scrollable" className="scroll-thin max-h-[560px] min-h-[240px] overflow-y-auto p-5">
                <Transcript transcript={call.transcript} thinking={thinking} />
                <div ref={transcriptEndRef} aria-hidden="true" />
              </div>
              <div className="rounded-b-[12px] border-t border-ink/15 bg-paper p-4">
                {finished ? (
                  wrapup
                ) : (
                  <>
                    {errors}
                    {inputForm("sm")}
                  </>
                )}
              </div>
            </section>
            {!finished && <div className={`${card} p-5`}>{rehearsal}</div>}
          </div>
          <div className="col-span-7 flex flex-col gap-6">
            <StageStepper current={result?.stage ?? null} reached={result?.stages ?? []} />
            <PredictionCard result={result} />
            <EntityCards entities={entities} />
          </div>
        </main>
      </div>
    );
  }

  const { found, missing } = summarizeEvidence(entities);
  const sheetTitle = entities.length > 0 ? `${entities.length} pieces of evidence` : "No evidence yet";

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/15 bg-paper px-4">
        <span className="inline-flex items-center gap-2">
          <Icon name="clock" className="h-5 w-5" />
          {timer(
            "font-mono text-lg font-semibold tabular-nums",
            <>
              {formatElapsed(call.elapsedSec)} <span className="font-sans text-[0.875rem] font-normal">wasted</span>
            </>,
          )}
        </span>
        <button type="button" onClick={onEndCall} className={btnDanger}>
          End call
        </button>
      </header>

      <main className="pb-[260px]">
        {h1}
        <div className="sticky top-14 z-20">
          <StageStepper
            variant="strip"
            current={result?.stage ?? null}
            reached={result?.stages ?? []}
          />
        </div>
        <div className="px-4 pt-4">
          <PredictionCard result={result} compact />
        </div>
        <div className="px-4 py-4">
          <Transcript transcript={call.transcript} thinking={thinking} />
          <div ref={transcriptEndRef} aria-hidden="true" />
        </div>
        {!finished && <div className="px-4 pb-4">{rehearsal}</div>}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30">
        <section
          aria-label="Evidence"
          className="rounded-t-[16px] border-t border-ink/15 bg-surface shadow-raised"
        >
          <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 rounded-full bg-ink/15" />
          <button
            type="button"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen((v) => !v)}
            className="flex min-h-11 w-full items-center justify-between px-4 text-left"
          >
            <span className="font-semibold">
              {sheetTitle}
              {entities.length > 0 && (
                <span className="ml-2 hidden text-[0.8125rem] font-normal text-muted min-[420px]:inline">
                  {found} of {KEY_KINDS.length} key clues
                </span>
              )}
            </span>
            <span className="text-[0.875rem] font-semibold text-green">
              {sheetOpen ? "Collapse" : "Expand"}
            </span>
          </button>
          {sheetOpen ? (
            <div tabIndex={0} role="region" aria-label="Evidence list, scrollable" className="scroll-thin max-h-[50vh] overflow-y-auto px-4 pb-3">
              <ul>
              {entities.map((e) => (
                <li
                  key={`${e.kind}-${e.value}`}
                  className="flex items-baseline justify-between gap-4 border-t border-ink/15 py-2"
                >
                  <span className="text-[0.875rem] text-muted">{ENTITY_LABELS[e.kind]}</span>
                  <span className="font-mono text-[0.9375rem] break-all text-right">{e.value}</span>
                </li>
              ))}
              {missing.map((kind) => (
                <li
                  key={`missing-${kind}`}
                  className="mt-2 flex items-baseline justify-between gap-4 rounded-[8px] border border-dashed border-ink/25 px-3 py-2"
                >
                  <span className="text-[0.875rem] text-muted">{ENTITY_LABELS[kind]}</span>
                  <span className="text-[0.875rem] text-muted">Waiting for caller…</span>
                </li>
              ))}
              </ul>
            </div>
          ) : (
            entities.length > 0 && (
              <div tabIndex={0} role="region" aria-label="Evidence chips, scrollable" className="scroll-thin overflow-x-auto px-4 pb-3">
                <ul className="flex gap-2">
                {entities.map((e) => (
                  <li key={`${e.kind}-${e.value}`} className="shrink-0">
                    <EvidenceChip>{e.value}</EvidenceChip>
                  </li>
                ))}
                </ul>
              </div>
            )
          )}
        </section>
        <div className="pb-safe border-t border-ink/15 bg-paper px-4 pt-3">
          {finished ? (
            wrapup
          ) : (
            <>
              {errors}
              {inputForm("lg")}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
