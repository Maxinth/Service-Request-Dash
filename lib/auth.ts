import type { User } from "./types";

export const TTL_SECONDS = 15 * 60;
export const ACCOUNTS: Record<string, User & { password: string }> = {
  "admin@test.local": { name: "Test Admin", role: "admin", password: "admin-demo" },
  "viewer@test.local": { name: "Test Viewer", role: "viewer", password: "viewer-demo" },
};
const g = globalThis as unknown as { sessions?: Map<string, { user: User; expires: number }> };
const sessions = (g.sessions ??= new Map());

export function createSession({ name, role }: User) {
  const id = crypto.randomUUID();
  sessions.set(id, { user: { name, role }, expires: Date.now() + TTL_SECONDS * 1000 });
  return id;
}
export const sessionId = (req: Request) => req.headers.get("cookie")?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1] ?? "";
export function getUser(req: Request): User | null {
  const s = sessions.get(sessionId(req));
  return s && s.expires > Date.now() ? s.user : null;
}
export const endSession = (req: Request) => sessions.delete(sessionId(req));
export const sameOrigin = (req: Request) => {
  const origin = req.headers.get("origin");
  return !origin || new URL(origin).host === req.headers.get("host");
};
export const fail = (status: number, message: string) => Response.json({ message }, { status });
