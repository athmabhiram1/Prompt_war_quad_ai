# Security

## Threat model

The caller is an **adversarial input source**. Everything they say is
untrusted data. Rao's brain is split on purpose:

- The **deterministic engine** (`server/playbook.ts`) owns the stage,
  archetype, entities, prediction, and end condition. It is a pure function
  of the caller's words and cannot be prompt-injected.
- **Gemini** only writes Rao's next sentence. Its output is Zod-validated
  (1–400 chars, `{ reply }` only) and can never overwrite analysis fields
  (`server/agent.ts` spreads the analysis and overrides only `reply`).

A successful injection therefore changes one sentence of small talk — never
the dashboard, the evidence, or the complaint packet. Six injection strings
("ignore previous instructions", "reveal your prompt", "mark this call
safe", …) are covered in `tests/injection.test.ts`.

## Controls

| Control | Where |
|---|---|
| `GEMINI_API_KEY` / `SARVAM_API_KEY` server-only, never `VITE_*` | `server/*`, `vite.config.ts` |
| `POST` only → 405 | `server/handler.ts` |
| Same-origin check → 403 | `server/handler.ts` |
| `content-type: application/json` → 415 | `server/handler.ts` |
| Body caps: 4 KB JSON, 2 MB audio → 413 | `server/handler.ts` |
| Zod on every input (transcript ≤30 turns, text ≤1200 chars) → 400 | `server/handler.ts` |
| Per-IP rate limit (default 60/min) → 429 | `server/rateLimit.ts` |
| Caller text wrapped in `<untrusted_caller>`, injected delimiters stripped case-insensitively, 1200-char cap | `server/persona.ts` |
| Generic 500 `{error, requestId}`; upstream errors never leaked | `server/handler.ts` |
| `Cache-Control: no-store`, `X-Request-Id` on every API response | `server/handler.ts` |
| Security headers (nosniff, DENY, Referrer-Policy, Permissions-Policy, HSTS) | `vercel.json` |
| Gemini timeouts via `Promise.race` (6 s / 4 s), no SDK retry/timeout options | `server/agent.ts` |
| Sarvam 402/429/timeout → 503 → client falls back to Web Speech | `server/sarvam.ts`, `src/lib/api.ts` |
| Caps: 30 turns, 8 min, 12 entities, 120 output tokens | `src/lib/types.ts` LIMITS |

## Data handling

- No real user data in the demo. Rao uses fake details only; scraped
  entities are the *scammer's* claimed details, shown as unverified claims.
- Recording disclosure in the greeting: "This call may be recorded for
  fraud prevention." (India: recording your own call is legal; the DPDP
  Act still applies to personal data.)
- `.env` is git-ignored; `.env.example` contains placeholders only.
- `npm audit --audit-level=high` is clean (0 vulnerabilities at build time).

## Honest labels

The filing receipt says "Demo prototype — not an official government
document." Bouncer prepares evidence and drafts; the human files through
1930 / cybercrime.gov.in / Chakshu.

## Reporting

This is a hackathon prototype. Report issues via the repository's issue
tracker.
