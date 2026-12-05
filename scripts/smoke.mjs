// 10 live checks against a running Bouncer (dev or production).
// Usage: node scripts/smoke.mjs [baseUrl]   (default http://localhost:5173)
// Exit code is non-zero on any failure.
const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` -- ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function req(path, init) {
  const res = await fetch(base + path, {
    ...init,
    signal: AbortSignal.timeout(10_000),
  });
  return res;
}

const VALID_AGENT_BODY = JSON.stringify({
  transcript: [],
  text: "This is Inspector Sharma from CBI Mumbai. You are under digital arrest for a parcel with MDMA.",
});

const COMPLAINT_BODY = JSON.stringify({
  complaint: {
    id: "NCRP-2026-00000",
    createdAt: new Date().toISOString(),
    complainant: { name: "Demo User", phone: "+91 90000 00000", city: "Bengaluru" },
    incident: {
      startedAt: new Date().toISOString(),
      durationSec: 120,
      caller: "+91 98XXXX XX10",
      channel: "phone",
    },
    suspect: { claimedAgency: "CBI", officer: "Inspector Sharma" },
    archetype: "digital_arrest",
    stages: ["contact", "authority"],
    transcript: [
      { speaker: "scammer", text: VALID_AGENT_BODY, at: Date.now() },
    ],
    entities: [],
    legal: ["BNS 308", "IT Act 66C"],
    actions: { chakshu: true, familyAlert: true, helpline1930: true },
    status: "draft",
  },
});

try {
  // 1. Page serves.
  const root = await req("/");
  check("1 GET / -> 200", root.status === 200, `got ${root.status}`);
  const html = await root.text();

  // 2. Agent rejects GET.
  const getAgent = await req("/api/agent");
  check("2 GET /api/agent -> 405", getAgent.status === 405, `got ${getAgent.status}`);

  // 3. Valid agent turn.
  const valid = await req("/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: VALID_AGENT_BODY,
  });
  check("3 POST /api/agent valid -> 200", valid.status === 200, `got ${valid.status}`);

  // 4. Malformed JSON.
  const bad = await req("/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not json",
  });
  check("4 POST /api/agent bad JSON -> 400", bad.status === 400, `got ${bad.status}`);

  // 5. Oversized body.
  const big = await req("/api/agent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ transcript: [], text: "x".repeat(5000) }),
  });
  check("5 POST /api/agent oversized -> 413", big.status === 413, `got ${big.status}`);

  // 6 + 7. Headers on the valid response.
  check("6 X-Request-Id present", !!valid.headers.get("x-request-id"));
  check(
    "7 Cache-Control no-store",
    (valid.headers.get("cache-control") ?? "").includes("no-store"),
    valid.headers.get("cache-control") ?? "(missing)",
  );

  // 8. Mock filing. Accept the documented { complaint } shape; fall back to a
  // transcript-only shape in case the file lane chose that contract.
  let file = await req("/api/file", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: COMPLAINT_BODY,
  });
  if (file.status !== 200) {
    file = await req("/api/file", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ transcript: [] }),
    });
  }
  check("8 POST /api/file -> 200", file.status === 200, `got ${file.status}`);

  // 9. Speak without a key must degrade to 503, never 500.
  const speak = await req("/api/speak", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: "Hello? Who is this, please?" }),
  });
  check(
    "9 POST /api/speak -> 200 or 503 (not 500)",
    speak.status === 200 || speak.status === 503,
    `got ${speak.status}`,
  );

  // 10. Root HTML is the Bouncer app.
  check("10 root HTML contains Bouncer", /bouncer/i.test(html));
} catch (error) {
  check("smoke harness", false, String(error));
}

process.exit(failures === 0 ? 0 : 1);
