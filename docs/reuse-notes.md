# Bouncer reuse notes — patterns only (no copied code)

> Rule for builders: STUDY ONLY. Reimplement everything in TypeScript for Bouncer.
> Nothing in this file is copied implementation code — only short value-names
> (model IDs, speaker IDs, field names) and prose descriptions of patterns.
> Verify each value against the live Sarvam / Twilio docs at build time.

---

## 1. uncoalesced/chakravyuh (Python, MIT)

License: MIT (`LICENSE` — "Copyright (c) 2026 Joel Anthony and Jammy").
Status: **STUDY ONLY, reimplement in TS. Do not port Python code.**

Files actually read:

- `src/chakravyuh/fsm.py`
- `src/chakravyuh/extract.py`
- `src/chakravyuh/report.py`
- `src/chakravyuh/contracts.py`
- `corpus/digital_arrest.json`
- `corpus/kyc_block.json`
- `docs/GUARDRAILS.md`

### Pattern A — deterministic persona FSM (from `fsm.py`)

- Five states: `PANIC → STALLING → BAITING → EXTRACTING → WRAPUP` (enum `State` in `fsm.py`).
- The FSM owns *what the persona is trying to do*; an optional LLM only words the line, and a scripted line always takes over on LLM failure/misbehaviour (`_llm_line() or _scripted(...)` structure).
- Transitions advance at most a few chained steps per scammer turn (`for _ in range(3)` loop with `break`), gated on: turn counts (`stall_turns`, `extract_turns`, `max_rounds`, `max_turns`, `max_seconds`), a pay-intent regex (`_PAY`), and whether the extractor found new rail intel (`any(i.kind in _RAIL ...)` where `_RAIL = upi/account/ifsc`).
- Fear first: stays in `PANIC` for at least one turn even if pay-intent matches, then stalls, then baits only after enough stalling, then extracts only after a rail identifier appears, then wraps up (and loops back to stalling for a second round before final wrap-up via `max_rounds`).
- Bot-accusation deflection: a `_BOT` regex (bot/robot/recording/AI) diverts to a scripted `DEFLECT` line without advancing state.
- Barge-in handling: `on_barge_in()` appends an interruption marker to the last assistant message so LLM context stays honest.
- `Reply` shape (from `contracts.py`): text + state + new intel + end-call flag.

How Bouncer adapts it in TS: implement a small synchronous state machine with the same five states and counter-based guards; keep line-selection (script bank → optional LLM paraphrase → output filter) as three separate functions so the call never goes silent. Tune the counters for a hackathon demo (shorter stall/extract counts).

What NOT to take: the Hindi/English script lines themselves (write Bouncer's own persona lines); the exact regex literals; the Python Enum/dataclass code.

### Pattern B — spoken-digit and spoken-symbol normalisation (from `extract.py`)

- Word-to-digit map covers English + Hindi variants (`eight/aath`, `nine/nau`, `double/triple/dabal`, `oh`, Devanagari digits via translation table).
- Runs of spoken number-words joined by spaces/commas/dots are collapsed to digits, but runs that yield fewer than 4 digits are left alone so ordinary words (`ek second`, `do not`) survive.
- Spoken punctuation is normalised before matching: joining letter-runs around `dot`, and mapping spoken `dot`/`slash` to `./` near identifiers.
- Four match passes are tried per utterance: raw, digit-converted, punctuation-normalised, and both — so `case dot verify at the rate ybl` and `nine eight seven six` both resolve.
- Rolling extractor keeps the previous utterance as a tail (`self._tail`) so an identifier split across two ASR chunks still matches; `seen` set dedupes repeats and `feed()` returns only new intel.

How Bouncer adapts it in TS: reimplement the same pipeline order (normalise → match → dedupe → tail-buffer) with a Bouncer-owned word map; unit-test with the corpus utterances below.

What NOT to take: the Python regex source; copy only the *idea* plus test expectations.

### Pattern C — format-only IFSC / UPI / phone validation (from `extract.py`)

- UPI: matches `local @ psp` plus spoken forms (`at`, `at the rate [of]`); a bare spoken `at` only counts when the right side is a known handle, otherwise it is ignored. Handle allow-list is a short PSP set (`okaxis`, `ybl`, `paytm`, `apl`, …); unknown handles are still captured but flagged `valid=false` with a note.
- IFSC: matches 4 letters + `0` + 6 alphanumerics with optional separators, uppercases and strips separators, requires length 11 and at least one digit in the branch part; a letter in the `0` position only passes for known bank codes. Bank allow-list is a short 4-letter set (`SBIN`, `HDFC`, `YESB`, …); unknown bank codes are captured as `valid=false`.
- Phone: strips non-digits, handles `91` prefix and leading `0`, accepts 10-digit mobiles starting 6–9 unless preceded by account context (`account/a/c/khata`); 9–18 digit runs become `account` unless preceded by `utr/ref/transaction/otp/pin`.
- URLs/APKs matched separately, including shorteners and `.apk` suffix.

How Bouncer adapts it in TS: same allow-list + `valid` flag discipline; never label anything verified/fraudulent — report says "format only".

What NOT to take: the allow-lists as exhaustive truth (treat as starter lists, re-check); the regex literals.

### Pattern D — incident report shape (from `report.py` + `contracts.py`)

- `Intel` dataclass fields: kind (`upi|account|ifsc|phone|url|apk`), value (normalised), valid (format-only), note, timestamp.
- `build_report()` emits: schema tag, generation time, simulated-session flag, call block (duration, turns, final state, scam-type classification, language), intel list, metrics block (engaged seconds + explicitly-labelled illustrative cost), and a manual-submission block (portal/channel names + phone numbers for Chakshu + "review and submit, identifiers are format-checked only" note).
- Scam-type classifier is keyword-count over the joined scammer text (electricity / parcel / digital-arrest / kyc).
- Transcript inclusion is opt-in (`include_transcript` flag, default off).

How Bouncer adapts it in TS: mirror the JSON shape (schema version, simulated flag, intel array, manual-submission note) for Bouncer's report panel/export.

What NOT to take: the illustrative cost-rate constant; the channel strings (verify current portal names at build time).

### Pattern E — guardrails (from `docs/GUARDRAILS.md`)

- Institutions (I4C/1930, cybercrime portal, Chakshu/Sanchar Saathi, NPCI/RBI) appear only as submission channels, never as criticism targets; approved framing is "complements awareness efforts".
- No real organisations/people in scammer or persona scripts — fictional names only, synthetic identifiers only (`.example` domains), lint-enforced.
- Statistics need same-line cited sources; demo counters labelled illustrative/simulated.
- Reports are "exports for a person to review and submit", never "automatically filed"; extraction is "format validation", never "confirmed fraud / verified mule".
- No retaliation surface: no hack-back, no probing, no contacting named people, no public naming of captured numbers; voiceprint/APK-detonation/remote-access/SIP-header work explicitly out of scope.
- Privacy: no audio stored by default, transcripts local + opt-in, identifiers minimal/deletable, own line only, legal review before anything beyond demo.

How Bouncer adapts it: adopt the same five rules verbatim as Bouncer policy (fictional scripts, synthetic test data, illustrative labels, manual-submit wording, no audio persistence).

### Corpus script shapes (structure only, from both `corpus/*.json`)

Each file is `{ id, title, lang, turns[], expect{} }`; each turn is `{ t, text }` with `t` in seconds; `expect` holds `account[]`, `ifsc[]`, `upi[]`, `phone[]`, (`apk[]`/`url[]` where relevant) plus `states_in_order[]` (the 8-step `PANIC,STALLING,STALLING,BAITING,EXTRACTING,STALLING,BAITING,EXTRACTING…→WRAPUP` walk). Bouncer reuses this *shape* for its own TS test fixtures with Bouncer-written utterances — including the adversarial utterances `at the rate [of]`, `letter-spaced IFSC`, `double/triple` digit runs, and Hindi digit words.

---

## 2. Sarvam voice config via pipecat-ai/sarvam-demo + pipecat (BSD-2-Clause)

License: BSD 2-Clause (per `Copyright (c) 2024–2026, Daily / SPDX-License-Identifier: BSD 2-Clause` headers in the pipecat files and `sarvam-demo/server/bot.py`).

Files actually read:

- `pipecat-ai/sarvam-demo` → `server/bot.py` (full pipeline + settings)
- `pipecat-ai/sarvam-demo` → repo README page (stage table: STT/LLM/TTS models)
- `pipecat-ai/pipecat` → `examples/voice/voice-sarvam.py` (minimal working config)
- `pipecat-ai/pipecat` → `src/pipecat/services/sarvam/tts.py` (model/speaker catalogues, ranges)
- `pipecat-ai/pipecat` → `src/pipecat/services/sarvam/stt.py` (model/mode/language handling, incl. `MODEL_CONFIGS` and the `codemix` warning)

### What pattern (exact working values found)

- STT: model `saaras:v4`, mode `codemix`, language `hi-IN` (from `server/bot.py`'s `SarvamSTTService(... mode="codemix", settings=... model="saaras:v4", language="hi-IN")`; README stage table agrees: `saaras:v4 / codemix / hi-IN`). Supported modes include `transcribe, translate, verbatim, translit, codemix` (from `stt.py`); default mode is `transcribe` and default language is `unknown` (auto-detect) per `MODEL_CONFIGS` — and `bot.py`'s comment warns auto-detect mistags mixed speech as `en-IN` and translates/drops the Hindi, which is why the demo pins `codemix` + `hi-IN`.
- TTS (low-latency demo): model `bulbul:v4-flash`, voice `simran_enhi_customer`, language `hi-IN` (from `server/bot.py`).
- TTS (simple example): model `bulbul:v3`, voice `shubh` (from `examples/voice/voice-sarvam.py`).
- TTS catalogue rules (from `tts.py`): `bulbul:v3` default speaker `shubh`, sample rate 24000 Hz, controls pace 0.5–2.0 / pitch −0.5–0.5 / loudness 0.1–2.5 / temperature 0.01–1.0, preprocessing always on; `bulbul:v4-flash` has **its own speaker catalogue — `bulbul:v3` names are not accepted** and unknown names are rejected by the API; `bulbul:v2` is deprecated and the API refuses it ("use bulbul:v3 instead").
- LLM: model `sarvam-105b-conversations` (from `server/bot.py`); code comment notes it answers in ~1s per reply versus 5–10s for `sarvam-105b`.
- Pipeline order pattern: transport in → STT → user aggregator (VAD-gated) → per-message language hint → LLM → TTS → transport out; greeting kicked off with an empty-context run frame; tool-call reporting optional.

### Elderly-Indian-male speaker IDs — honest result

Neither source names an elderly-male voice. `voice-sarvam.py` only shows `shubh`; the demo only shows `simran_enhi_customer` (female-coded host persona); `tts.py` lists `bulbul:v3` speaker names with **no age metadata**. Male-coded `bulbul:v3` candidates to audition for Bouncer's elderly persona (from `tts.py`'s `SarvamTTSSpeakerV3` list): `aditya, rahul, rohan, amit, dev, ratan, varun, manan, sumit, kabir, aayan, ashutosh, advait, shubh`. `bulbul:v4-flash` needs a separate lookup in Sarvam docs (default there is `shubh_en_narration_gentle`). Do not claim any of these sounds elderly — audition at build time and record the pick.

How Bouncer adapts it in TS: call Sarvam REST/WS directly (no pipecat dependency) with STT `saaras:v4 + codemix + hi-IN` and TTS starting point `bulbul:v3 + shubh`-or-auditioned-male-voice (fallback: `bulbul:v4-flash` with a v4-catalogue voice), language `hi-IN`; keep the VAD → STT → LLM → TTS stage order and the greeting-on-connect trigger.

What NOT to take: the pipecat pipeline framework itself; `bulbul:v2` names (`anushka, abhilash, manisha, vidya, arya, karun, hitesh` — deprecated); v3 speaker names used against `v4-flash`.

---

## 3. victalejo/llm_convo (Python, MIT)

License: MIT (`LICENSE` — "Copyright (c) 2023 Shrivu Shankar").
Status: stretch-only (Twilio voice path). Patterns, not code.

Files actually read:

- `llm_convo/audio_output.py`
- `llm_convo/twilio_io.py`
- `llm_convo/agents.py`
- `llm_convo/conversation.py`
- repo README page (feature list + module table)

### What pattern

- TTS-provider abstraction (from `audio_output.py`): one abstract `TTSClient` with a single `text_to_mp3(text, output_fn?)` method; concrete `GoogleTTS` (default), `OpenAITTS` (voices listed as `alloy, echo, fable, onyx, nova, shimmer`; models `tts-1 / tts-1-hd`), `ElevenLabsTTS` (by `voice_id`, default Rachel ID shown); both cloud providers fall back to `gTTS` inside an exception handler so synthesis failure never kills the call.
- Twilio `<Play>` audio-cache (from `twilio_io.py`): synthesised MP3s are written to a static dir served at `/audio/<key>`; per-utterance cache keys are UUID hex (`uuid4().hex`, keyed by text to avoid collisions); playback is a REST `call.update()` with TwiML `<Play>https://<host>/audio/<key></Play>` followed by a long `<Pause>`; `play()` sleeps for the measured audio duration (+ small pad) obtained via an `ffprobe`-based `get_duration()`. Media-stream ingest is base64 `mulaw→lin` chunks off the websocket (`start/media/stop` events) piped into a Whisper stream.
- Fallback-phrase + thinking-phrase (from `agents.py` + `conversation.py`): `OpenAIChat.get_response()` returns a constant fallback sentence on any exception; `TwilioCaller` speaks a short thinking phrase (default `"OK"`) while waiting for the transcription, and its `_say()` swallows synthesis/playback exceptions with a log so the bridge survives; `run_conversation()` alternates two agents and ends cleanly on empty response or exception.
- Trust boundary (from `twilio_io.py` + README): webhook signature validated with `RequestValidator` on `/incoming-voice`; validation off only for local dev; `TwilioServer` requires the three `TWILIO_*` env vars at construction.

How Bouncer adapts it in TS (stretch only): one `synthesize(text): Buffer/file` interface with Sarvam-first + silent-fallback; UUID-named audio cache served over HTTPS with `<Play>` + duration sleep; constant fallback + thinking filler on any STT/LLM/TTS error; signature validation on the voice webhook.

What NOT to take: the Flask/gevent/websocket server code; `gTTS`/OpenAI/ElevenLabs provider code (Bouncer uses Sarvam); local-mic/terminal agent classes.

---

## 4. twilio-labs/call-gpt (MIT)

License: MIT (`LICENSE` — "Copyright (c) 2023 Craig Dennis").
Status: reference only — 3-line plumbing pattern (from repo README page).

- Incoming call → Twilio answers with a `<Stream>` TwiML verb pointing at the app's websocket, which opens a bidirectional media-stream socket carrying both call legs.
- App fans audio out to STT / LLM / TTS services and streams synthesised audio back down the same socket (with chunking/interruption support), keeping GPT chat history across turns.
- Outbound/test path uses the REST `calls.create()` with the same TwiML plus `npm run inbound/outbound` scripts and an ngrok tunnel for local dev.

Bouncer relevance: if the stretch Twilio path is built, this is the socket shape to reimplement in TS; `llm_convo` (above) is the more directly reusable `<Play>`-cache variant.

---

## 5. Concrete values to copy (names/IDs only — no logic)

Sarvam STT (from `sarvam-demo/server/bot.py` + `pipecat/.../stt.py`):

- `model = saaras:v4`, `mode = codemix`, `language = hi-IN` (do not ship auto-detect/`unknown` for Hinglish callers).
- Other valid modes (from `stt.py`): `transcribe, translate, verbatim, translit, codemix`.

Sarvam TTS (from `sarvam-demo/server/bot.py`, `pipecat/examples/voice/voice-sarvam.py`, `pipecat/.../tts.py`):

- Working pairs: `bulbul:v3 + shubh` / `bulbul:v4-flash + simran_enhi_customer` (+ `language hi-IN`).
- `bulbul:v3` male-voice audition shortlist (no age info in source — listen before picking): `aditya, rahul, rohan, amit, dev, ratan, varun, manan, sumit, kabir, aayan, ashutosh, advait, shubh`.
- `bulbul:v4-flash` does NOT accept v3 names; look up its catalogue in Sarvam docs (only default `shubh_en_narration_gentle` seen in source).
- Voice ranges: pace `0.5–2.0`, pitch `−0.5–0.5`, loudness `0.1–2.5`, temperature `0.01–1.0`, 24000 Hz; never request `bulbul:v2`.
- LLM: `sarvam-105b-conversations` (fast variant).

Corpus test shapes for Bouncer TS tests (structure from `corpus/digital_arrest.json`, `corpus/kyc_block.json`):

- Fixture shape: `{ id, title, lang, turns: [{t, text}], expect: { account[], ifsc[], upi[], phone[], (apk[]|url[]), states_in_order[] } }`.
- Must-pass utterance kinds: `five zero one zero…` digit runs, `double/triple` multipliers, Hindi digit words (`nau aath saat…`), letter-spaced bank codes (`K K B K zero…`), `kyc.desk@okaxis`-style dotted locals, `at the rate [of]` spoken `@`, `.example` APK/URL watch-outs.
- Expected normalised values (for backend tests, not user-facing copy): `501002345678`, `KKBK0004567`, `case.verify@ybl`, `+919876501234` (digital-arrest set); `334455667788`, `YESB0000771`, `kyc.desk@okaxis`, `+918800123456`, `https://kyc-update.example/greenfield-support.apk` (kyc set). All synthetic.

Twilio stretch constants (from `llm_convo` sources): TwiML verbs `<Stream>`, `<Play>`, `<Pause length="60"/>`; cache key = `uuid4().hex` per utterance; fallback sentence `Sorry, I'm having trouble responding right now. Could you repeat that?`; thinking filler `OK`; webhook validation via Twilio request signature.
