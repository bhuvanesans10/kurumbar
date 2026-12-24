import type { IncomingMessage, ServerResponse } from "http";
import { createFastifyServer } from "../src/main";

let cachedServerPromise: ReturnType<typeof createFastifyServer> | null = null;

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (!cachedServerPromise) {
    cachedServerPromise = createFastifyServer().catch((err) => {
      cachedServerPromise = null;
      throw err;
    });
  }
  const fastifyInstance = await cachedServerPromise;
  fastifyInstance.server.emit("request", req, res);
}
