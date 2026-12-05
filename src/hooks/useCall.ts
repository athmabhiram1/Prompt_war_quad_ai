import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AgentResult, Turn } from "../lib/types";
import { postAgent, speakViaServer } from "../lib/api";
import { getScript } from "../lib/demoScripts";
import { useSpeechSynthesis } from "./useSpeechSynthesis";

export type CallPhase = "ringing" | "live" | "thinking" | "wrapup" | "ended";
export type VoiceState = "idle" | "recording" | "transcribing" | "speech";

export interface CallState {
  phase: CallPhase;
  transcript: Turn[];
  result: AgentResult | null;
  startedAt: number | null;
  elapsedSec: number;
  error: string | null;
  simulateOn: boolean;
  voiceState: VoiceState;
  setVoiceState: (v: VoiceState) => void;
  answer: (scriptId?: string) => void;
  sendScammerLine: (text: string) => Promise<void>;
  playScriptedDemo: (scriptId: string) => void;
  stopSimulation: () => void;
  endCall: () => void;
  reset: () => void;
}

const SIMULATE_DELAY_MS = 2600;

export function useCall(): CallState {
  const [phase, setPhase] = useState<CallPhase>("ringing");
  const [transcript, setTranscript] = useState<Turn[]>([]);
  const [result, setResult] = useState<AgentResult | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [simulateOn, setSimulateOn] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");

  const abortRef = useRef<AbortController | null>(null);
  const simTimer = useRef<number | null>(null);
  const mounted = useRef(true);
  const { speak } = useSpeechSynthesis();

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abortRef.current?.abort();
      if (simTimer.current) window.clearTimeout(simTimer.current);
    };
  }, []);

  // Timer
  useEffect(() => {
    if (startedAt == null || phase === "ended") return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [startedAt, phase]);

  const speakReply = useCallback(
    async (text: string) => {
      const ok = await speakViaServer(text);
      if (!ok) await speak(text);
    },
    [speak],
  );

  const sendScammerLine = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || phase === "ended" || phase === "wrapup") return;
      const start = startedAt ?? Date.now();
      if (startedAt == null) setStartedAt(start);
      setPhase("thinking");
      setError(null);
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await postAgent(transcript, text, start, controller.signal);
        if (!mounted.current || controller.signal.aborted) return;
        const now = Date.now();
        setTranscript((prev) => [
          ...prev,
          { speaker: "scammer", text, at: now },
          { speaker: "rao", text: res.reply, at: now },
        ]);
        setResult(res);
        setPhase(res.shouldEnd ? "wrapup" : "live");
        await speakReply(res.reply);
      } catch {
        if (!mounted.current) return;
        setError("Bouncer lost the line for a moment. Your words are safe — try again.");
        setPhase("live");
      }
    },
    [phase, result, speakReply, startedAt, transcript],
  );

  const stopSimulation = useCallback(() => {
    setSimulateOn(false);
    if (simTimer.current) window.clearTimeout(simTimer.current);
    simTimer.current = null;
  }, []);

  const answer = useCallback(
    (scriptId?: string) => {
      const start = Date.now();
      setStartedAt(start);
      setElapsedSec(0);
      setTranscript([]);
      setResult(null);
      setError(null);
      setPhase("live");
      const greeting =
        "Hello? Who is this, please? Sorry, my hearing is not so good. This call may be recorded for fraud prevention.";
      setTranscript([{ speaker: "rao", text: greeting, at: start }]);
      void speakReply(greeting).then(() => {
        if (scriptId) {
          // begin scripted run after the greeting
        }
      });
      if (scriptId) {
        const script = getScript(scriptId);
        setSimulateOn(true);
        let i = 0;
        const step = () => {
          if (!mounted.current) return;
          const line = script.scammerLines[i];
          if (line == null) {
            setSimulateOn(false);
            return;
          }
          i += 1;
          void sendScammerLineRef.current(line).then(() => {
            if (!mounted.current) return;
            simTimer.current = window.setTimeout(step, SIMULATE_DELAY_MS);
          });
        };
        simTimer.current = window.setTimeout(step, 1800);
      }
    },
    [speakReply],
  );

  // sendScammerLine changes identity each render; keep a ref for the loop.
  const sendScammerLineRef = useRef(sendScammerLine);
  sendScammerLineRef.current = sendScammerLine;

  const playScriptedDemo = useCallback(
    (scriptId: string) => {
      if (phase === "ringing" || startedAt == null) {
        answer(scriptId);
        return;
      }
      stopSimulation();
      const script = getScript(scriptId);
      setSimulateOn(true);
      let i = 0;
      const step = () => {
        if (!mounted.current) return;
        const line = script.scammerLines[i];
        if (line == null) {
          setSimulateOn(false);
          return;
        }
        i += 1;
        void sendScammerLineRef.current(line).then(() => {
          if (!mounted.current) return;
          simTimer.current = window.setTimeout(step, SIMULATE_DELAY_MS);
        });
      };
      simTimer.current = window.setTimeout(step, 600);
    },
    [answer, phase, startedAt, stopSimulation],
  );

  const endCall = useCallback(() => {
    stopSimulation();
    abortRef.current?.abort();
    setPhase("ended");
    setElapsedSec(startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0);
  }, [startedAt, stopSimulation]);

  const reset = useCallback(() => {
    stopSimulation();
    abortRef.current?.abort();
    setPhase("ringing");
    setTranscript([]);
    setResult(null);
    setStartedAt(null);
    setElapsedSec(0);
    setError(null);
  }, [stopSimulation]);

  const value = useMemo<CallState>(
    () => ({
      phase,
      transcript,
      result,
      startedAt,
      elapsedSec,
      error,
      simulateOn,
      voiceState,
      setVoiceState,
      answer,
      sendScammerLine,
      playScriptedDemo,
      stopSimulation,
      endCall,
      reset,
    }),
    [
      phase, transcript, result, startedAt, elapsedSec, error,
      simulateOn, voiceState, answer, sendScammerLine,
      playScriptedDemo, stopSimulation, endCall, reset,
    ],
  );
  return value;
}

export function formatElapsed(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
