# Architecture

## One-page view

```
┌─ Browser (React) ────────────────────────────────┐
│ Landing → CallScreen → ComplaintView → Receipt   │
│ useCall state machine · transcript · stepper     │
│ lib/api.ts: typed fetch, aborts, OFFLINE fallback│
└──────┬───────────────────────────────▲───────────┘
       │ POST /api/agent               │ audio
       │ POST /api/transcribe (audio)  │ POST /api/speak
┌──────▼───────────────────────────────┴───────────┐
│ Vercel Functions (api/*.ts → server/handler.ts)  │
│ policy: 405→403→415→413→400→429→500, no-store    │
│  ├─ playbook.ts  deterministic analysis (pure)   │
│  ├─ persona.ts   prompt, fallback lines (pure)   │
│  ├─ agent.ts     analyze + Gemini reply-only     │
│  ├─ sarvam.ts    Saaras STT / Bulbul TTS         │
│  ├─ complaint.ts packet builder (pure)           │
│  └─ offline.ts   same turn with no model at all  │
└──────────────────────────────────────────────────┘
```

## Design decisions

1. **Deterministic state, model prose.** The engine is a pure function of
   the transcript, so it is fully testable and injection-proof. Gemini is
   an interchangeable sentence-writer with a scripted fallback
   (`offline.ts` runs the identical turn with zero network).
2. **Thin host entries, one handler.** `api/*.ts` export a single fetch
   function delegating to `server/handler.ts`, which holds all policy.
   The same handler runs under Vercel Functions and the Vite dev server
   (`localApi` in `vite.config.ts`), so dev and production cannot drift.
3. **Voice is a layer, not the brain.** Sarvam STT/TTS, Web Speech, and
   `speechSynthesis` are three interchangeable transports behind
   `/api/transcribe` + `/api/speak` (503 = "use the browser fallback").
   Twilio (stretch) reuses the same `runAgent` over TwiML.
4. **The packet is derived, never collected.** `buildComplaint` recomputes
   everything from the transcript, so text-mode, voice-mode, scripted, and
   phone calls all produce identical artefacts.
5. **Shared contract, no runtime deps.** `src/lib/types.ts` is imported by
   browser, server, and tests. `speaker: "scammer" | "rao"` turns,
   `LIMITS` caps, and the `Analysis`/`AgentResult` split keep every lane
   honest.

## Data flow (one turn)

1. Mic (`MediaRecorder` ≤25 s) → `/api/transcribe` → text
   (or typed text, or a scripted line).
2. `{ transcript, text, startedAt }` → `/api/agent` → deterministic
   `analyze()` + Gemini `{ reply }` (or fallback line).
3. Reply text → `/api/speak` → Bulbul audio (or `speechSynthesis`).
4. UI appends both turns; stepper/prediction/entities update; on
   `shouldEnd`, the wrap-up line plays and the packet is built.

## Failure philosophy

Every external dependency (Gemini, Sarvam, network, mic) has a tested
degradation path, and the final artefact — the complaint packet — needs
nothing but the transcript. The demo cannot die; it can only get quieter.
