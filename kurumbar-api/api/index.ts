import type { IncomingMessage, ServerResponse } from "http";
import Module from "module";
import path from "path";

type ResolveFn = (
  request: string,
  parent: unknown,
  isMain: boolean,
  options: unknown,
) => string;

const moduleWithResolve = Module as unknown as { _resolveFilename: ResolveFn };
const rootDir = path.resolve(__dirname, "..");
const originalResolveFilename = moduleWithResolve._resolveFilename;

moduleWithResolve._resolveFilename = function (
  request: string,
  parent: unknown,
  isMain: boolean,
  options: unknown,
): string {
  if (request.startsWith("src/")) {
    const resolved = path.join(rootDir, request);
    return originalResolveFilename.call(this, resolved, parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

let cachedServerPromise: Promise<import("fastify").FastifyInstance> | null =
  null;

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  if (!cachedServerPromise) {
    cachedServerPromise = (async () => {
      const { createFastifyServer } = await import("../src/main");
      return createFastifyServer();
    })().catch((err) => {
      cachedServerPromise = null;
      throw err;
    });
  }
  const fastifyInstance = await cachedServerPromise;
  fastifyInstance.server.emit("request", req, res);
}
