import { createHmac, timingSafeEqual } from "node:crypto";
import type { User } from "./types";

export const TTL_SECONDS = 15 * 60;
export const ACCOUNTS: Record<string, User & { password: string }> = {
  "admin@test.local": {
    name: "Test Admin",
    role: "admin",
    password: "admin-demo",
  },
  "viewer@test.local": {
    name: "Test Viewer",
    role: "viewer",
    password: "viewer-demo",
  },
};

const g = globalThis as unknown as {
  sessions?: Map<string, { user: User; expires: number }>;
};
const sessions = (g.sessions ??= new Map());
const SESSION_SECRET =
  process.env.SESSION_SECRET ?? "service-request-dashboard-local-mock-secret";

function sign(value: string) {
  return createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

export function createSession({ name, role }: User) {
  const id = crypto.randomUUID();
  sessions.set(id, {
    user: { name, role },
    expires: Date.now() + TTL_SECONDS * 1000,
  });
  return id;
}

export function createSignedSession({ name, role }: User) {
  const payload = Buffer.from(
    JSON.stringify({ name, role, expires: Date.now() + TTL_SECONDS * 1000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export const sessionId = (req: Request) =>
  req.headers.get("cookie")?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1] ?? "";

export function getUser(req: Request): User | null {
  const id = sessionId(req);
  const inMemory = sessions.get(id);
  if (inMemory && inMemory.expires > Date.now()) return inMemory.user;

  const separator = id.lastIndexOf(".");
  if (separator < 1) return null;

  const payload = id.slice(0, separator);
  const signature = id.slice(separator + 1);
  const expected = sign(payload);

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  )
    return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { name: string; role: "admin" | "viewer"; expires: number };
    if (
      !decoded.name ||
      (decoded.role !== "admin" && decoded.role !== "viewer") ||
      decoded.expires <= Date.now()
    )
      return null;
    return { name: decoded.name, role: decoded.role };
  } catch {
    return null;
  }
}

export const endSession = (req: Request) => sessions.delete(sessionId(req));
export const sameOrigin = (req: Request) => {
  const origin = req.headers.get("origin");
  return !origin || new URL(origin).host === req.headers.get("host");
};
export const fail = (status: number, message: string) =>
  Response.json({ message }, { status });
