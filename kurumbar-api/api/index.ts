import type { IncomingMessage, ServerResponse } from "http";
import fs from "fs";
import Module from "module";
import path from "path";

type ResolveFn = (
  request: string,
  parent: unknown,
  isMain: boolean,
  options: unknown,
) => string;

const moduleWithResolve = Module as unknown as { _resolveFilename: ResolveFn };
const distDir = path.resolve(__dirname, "..", "dist");
const srcDir = path.resolve(__dirname, "..", "src");
const targetBaseDir = fs.existsSync(path.join(distDir, "main.js"))
  ? distDir
  : srcDir;
const originalResolveFilename = moduleWithResolve._resolveFilename;

moduleWithResolve._resolveFilename = function (
  request: string,
  parent: unknown,
  isMain: boolean,
  options: unknown,
): string {
  if (request.startsWith("src/")) {
    const subPath = request.slice(4);
    const resolved = path.join(targetBaseDir, subPath);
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
      const entryPath = fs.existsSync(path.join(distDir, "main.js"))
        ? path.join(distDir, "main.js")
        : "../src/main";
      const mod = (await import(entryPath)) as {
        createFastifyServer: () => Promise<import("fastify").FastifyInstance>;
      };
      return mod.createFastifyServer();
    })().catch((err) => {
      cachedServerPromise = null;
      throw err;
    });
  }
  const fastifyInstance = await cachedServerPromise;
  fastifyInstance.server.emit("request", req, res);
}
