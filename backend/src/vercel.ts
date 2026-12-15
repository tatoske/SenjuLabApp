import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "./app.js";

let appPromise: ReturnType<typeof createApp> | null = null;

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  if (!appPromise) {
    appPromise = createApp();
  }
  const app = await appPromise;
  await app.ready();
  app.server.emit("request", req, res);
}
