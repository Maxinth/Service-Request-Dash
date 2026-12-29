import { beforeEach, expect, test } from "vitest";
import { POST as auth } from "../app/api/auth/[action]/route";
import { POST } from "../app/api/requests/[id]/cancel/route";
import { createSession } from "../lib/auth";
import { listRequests, resetStore } from "../lib/store";
import { applyEvent } from "../lib/sync";

beforeEach(resetStore);
const cancel = (id: string, role?: "admin" | "viewer") =>
  POST(
    new Request("http://x", {
      method: "POST",
      headers: role
        ? { cookie: `sid=${createSession({ name: "t", role })}` }
        : {},
    }),
    { params: Promise.resolve({ id }) },
  );

test("filters and paginates on the server", () => {
  const res = listRequests(
    new URLSearchParams({ status: "pending", page: "2", pageSize: "5" }),
  );
  expect(res.total).toBe(8);
  expect(res.items).toHaveLength(3);
  expect(res.items.every((r) => r.status === "pending")).toBe(true);
});
test("enforces cancellation rules", async () => {
  expect((await cancel("REQ-1001")).status).toBe(401);
  expect((await cancel("REQ-1001", "viewer")).status).toBe(403);
  expect((await cancel("REQ-1002", "admin")).status).toBe(409);
  expect((await cancel("NOPE", "admin")).status).toBe(404);
  expect((await cancel("REQ-1001", "admin")).status).toBe(200);
  expect((await cancel("REQ-1001", "admin")).status).toBe(409);
});
test("ignores duplicate and older events", () => {
  const entity = { id: "A", seq: 5, updatedAt: "new", status: "completed" };
  const event = (seq: number) => ({
    eventId: `EV-${seq}`,
    seq,
    at: "later",
    type: "request" as const,
    entityId: "A",
    changes: { status: "accepted" as const },
  });
  expect(applyEvent(entity, event(5))).toBe(entity);
  expect(applyEvent(entity, event(4))).toBe(entity);
  expect(applyEvent(entity, event(6)).status).toBe("accepted");
});
test("rejects logins for names that are not real accounts", async () => {
  for (const body of [
    { email: "__proto__" },
    { email: "constructor" },
    { email: "toString" },
    null,
  ]) {
    const res = await auth(
      new Request("http://x", { method: "POST", body: JSON.stringify(body) }),
      { params: Promise.resolve({ action: "login" }) },
    );
    expect(res.status).toBe(401);
  }
});
