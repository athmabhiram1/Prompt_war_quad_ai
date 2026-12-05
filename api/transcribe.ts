import { handleTranscribe } from "../server/handler.js";

// Named Web handlers so serverless runtimes take the Web Standard path.
// The handler enforces POST-only itself (other methods get its own 405).
export const GET = (req: Request) => handleTranscribe(req);
export const POST = GET;
export const PUT = GET;
export const DELETE = GET;
export const PATCH = GET;
