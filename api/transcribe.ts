import { handleTranscribe } from "../server/handler.js";

export default (req: Request) => handleTranscribe(req);
