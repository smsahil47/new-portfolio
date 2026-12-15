// Serves /api/contact from api/contact.ts during `vite dev` and `vite preview`, so the form can be
// exercised locally. On Vercel the same file runs as a serverless function.
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect, Plugin } from "vite";
import { POST } from "../api/contact";

async function handle(req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) {
  if (req.url?.split("?")[0] !== "/api/contact") return next();
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("allow", "POST");
    return res.end();
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const response = await POST(
    new Request(`http://${req.headers.host ?? "localhost"}${req.url}`, { method: "POST", headers, body: Buffer.concat(chunks) }),
  );
  res.statusCode = response.status;
  response.headers.forEach((v, k) => res.setHeader(k, v));
  res.end(await response.text());
}

export function apiDev(): Plugin {
  return {
    name: "portfolio:api-dev",
    configureServer(server) {
      server.middlewares.use((req, res, next) => void handle(req, res, next).catch(next));
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => void handle(req, res, next).catch(next));
    },
  };
}
