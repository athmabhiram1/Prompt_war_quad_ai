import type { AgentRequest, AgentResult, Analysis, Turn } from "../src/lib/types.js";
import { fallbackReply, wrapUpLine } from "./persona.js";
import { analyze } from "./playbook.js";

/** Prior turns plus the scammer's latest line. */
export function withLatestLine(request: AgentRequest, now: number): Turn[] {
  return [...request.transcript, { speaker: "scammer", text: request.text, at: now }];
}

export function analyzeRequest(request: AgentRequest, now: number): Analysis {
  return analyze(withLatestLine(request, now), { startedAt: request.startedAt, now });
}

/** The scripted reply for this turn: the wrap-up line once the call should end, otherwise a stage line. */
export function scriptedReply(request: AgentRequest, analysis: Analysis): string {
  if (analysis.shouldEnd) return wrapUpLine(analysis.archetype);
  const scammerTurns = request.transcript.filter((turn) => turn.speaker === "scammer").length;
  return fallbackReply(analysis.stage, scammerTurns);
}

/**
 * The full agent turn without a model. Pure, so the browser can run it when the
 * network or the API is unavailable and the demo still completes.
 */
export function offlineResult(request: AgentRequest, now: number = Date.now()): AgentResult {
  const analysis = analyzeRequest(request, now);
  return { ...analysis, reply: scriptedReply(request, analysis), source: "fallback" };
}
