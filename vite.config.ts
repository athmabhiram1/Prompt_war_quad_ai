/// <reference types="vitest/config" />
import type { IncomingMessage, ServerResponse } from "node:http";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Server-only env vars copied into process.env for the local API. Never VITE_*. */
const SERVER_ENV_KEYS = ["GEMINI_API_KEY", "GEMINI_MODEL", "GEMINI_FALLBACK_MODEL", "RATE_LIMIT_PER_MIN", "SARVAM_API_KEY", "SARVAM_TTS_SPEAKER"];

const API_ROUTES: Record<string, string> = {
  "/api/agent": "/api/agent.ts",
  "/api/file": "/api/file.ts",
  "/api/transcribe": "/api/transcribe.ts",
  "/api/speak": "/api/speak.ts",
};

async function toWebRequest(req: IncomingMessage): Promise<Request> {
  const url = `http://${req.headers.host ?? "localhost"}${req.url ?? "/"}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  const method = req.method ?? "GET";
  if (method === "GET" || method === "HEAD") return new Request(url, { method, headers });

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return new Request(url, { method, headers, body: Buffer.concat(chunks) });
}

async function sendWebResponse(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}

/** Serves the Vercel `api/*.ts` handlers from the Vite dev server, so `npm run dev` needs no Vercel CLI. */
type ApiHandlerFn = (request: Request) => Promise<Response>;
type ApiModuleShape = ApiHandlerFn | { fetch: ApiHandlerFn };

function localApi(): Plugin {
  return {
    name: "bouncer-local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const entry = API_ROUTES[(req.url ?? "").split("?")[0] ?? ""];
        if (!entry) return next();
        try {
          const mod = (await server.ssrLoadModule(entry)) as {
            default?: ApiModuleShape;
            [method: string]: ApiModuleShape | undefined;
          };
          const method = (req.method ?? "GET").toUpperCase();
          const candidate = mod[method];
          const target =
            typeof mod.default === "function"
              ? mod.default
              : (candidate ?? mod.default);
          const fn: ApiHandlerFn | undefined =
            typeof target === "function" ? target : target?.fetch;
          if (!fn) {
            res.statusCode = 500;
            res.end();
            return;
          }
          await sendWebResponse(res, await fn(await toWebRequest(req)));
        } catch (error) {
          server.config.logger.error(`[local-api] ${String(error)}`);
          res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of SERVER_ENV_KEYS) {
    const value = env[key];
    if (value && !process.env[key]) process.env[key] = value;
  }

  return {
    plugins: [react(), tailwindcss(), localApi()],
    test: {
      environment: "node",
      include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
      setupFiles: ["tests/setup.ts"],
      restoreMocks: true,
    },
  };
});
