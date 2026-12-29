import { STATUSES, type LiveEvent, type Provider, type RequestPage, type ServiceRequest, type Status } from "./types";

const STEP_MS = 2000;
function seed() {
  const start = Date.now();
  const iso = (minutesAgo: number) => new Date(start - minutesAgo * 60_000).toISOString();
  const providers: Provider[] = Array.from({ length: 6 }, (_, i) => ({
    id: `PRV-${i + 1}`, name: `Provider ${i + 1}`, status: i === 5 ? "offline" : i % 2 ? "busy" : "available",
    lat: 23.75 + i * 0.012, lng: 90.37 + ((i * 7) % 6) * 0.012, updatedAt: iso(i === 5 ? 10 : 0), seq: 0,
  }));
  const requests: ServiceRequest[] = Array.from({ length: 32 }, (_, i) => {
    const status = STATUSES[i % 4];
    return {
      id: `REQ-${1001 + i}`, customer: `Customer ${String(i + 1).padStart(2, "0")}`, status,
      providerId: status === "pending" ? null : `PRV-${(i % 5) + 1}`,
      pickup: { lat: 23.74 + (i % 8) * 0.01, lng: 90.36 + (i % 5) * 0.01 },
      destination: { lat: 23.8 - (i % 6) * 0.01, lng: 90.42 - (i % 7) * 0.008 },
      createdAt: iso(i * 17 + 30), updatedAt: iso(i * 11 + 5), seq: 0,
    };
  });
  return { providers, requests, events: [] as LiveEvent[], seq: 0, steps: 0, start };
}
// globalThis keeps one store across route modules and dev reloads.
const g = globalThis as unknown as { opsStore?: ReturnType<typeof seed> };
export const db = () => (g.opsStore ??= seed());
export const resetStore = () => { g.opsStore = seed(); };

function setStatus(r: ServiceRequest, status: Status) {
  const s = db(), seq = ++s.seq, at = new Date().toISOString();
  Object.assign(r, { status, seq, updatedAt: at });
  s.events.push({ eventId: `EV-${seq}`, seq, at, type: "request", entityId: r.id, changes: { status } });
}

/** Deterministic simulator, advanced lazily when the API is read (no background timers). */
export function tick(now = Date.now()) {
  const s = db();
  const due = Math.floor((now - s.start) / STEP_MS);
  s.steps = Math.max(s.steps, due - 50); // bounded catch-up after idle time
  while (s.steps < due) {
    const n = ++s.steps;
    const p = s.providers[n % 5]; // PRV-6 never reports, to demonstrate staleness
    const seq = ++s.seq, at = new Date(now).toISOString();
    const changes = { lat: p.lat + Math.sin(n) * 0.002, lng: p.lng + Math.cos(n) * 0.002 };
    Object.assign(p, changes, { seq, updatedAt: at });
    s.events.push({ eventId: `EV-${seq}`, seq, at, type: "provider", entityId: p.id, changes });
    if (n % 8 === 0) {
      // REQ-1001 to 1008 are left alone so there are stable records to test with.
      const r = s.requests.slice(8).find((x) => x.status === "pending" || x.status === "accepted");
      if (r) {
        r.providerId ??= p.id;
        setStatus(r, r.status === "pending" ? "accepted" : "completed");
      }
    }
  }
  s.events = s.events.slice(-500);
}

export function listRequests(q: URLSearchParams): RequestPage {
  const all = db().requests;
  const search = (q.get("search") ?? "").trim().toLowerCase();
  const status = q.get("status");
  const sort = (["id", "customer", "providerId", "status", "createdAt", "updatedAt"] as const).find((k) => k === q.get("sort")) ?? "createdAt";
  const dir = q.get("dir") === "asc" ? 1 : -1;
  const pageSize = Math.min(50, Math.max(1, Math.floor(Number(q.get("pageSize")) || 10)));
  const rows = all
    .filter((r) => (!status || r.status === status) && `${r.id} ${r.customer} ${r.providerId ?? ""}`.toLowerCase().includes(search))
    .sort((a, b) => dir * String(a[sort] ?? "").localeCompare(String(b[sort] ?? "")));
  const page = Math.min(Math.max(1, Math.floor(Number(q.get("page")) || 1)), Math.max(1, Math.ceil(rows.length / pageSize)));
  const counts = Object.fromEntries(STATUSES.map((x) => [x, all.filter((r) => r.status === x).length])) as RequestPage["counts"];
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize, counts };
}

export function cancelRequest(id: string): { code: 200 | 404 | 409; request?: ServiceRequest } {
  const request = db().requests.find((r) => r.id === id);
  if (!request) return { code: 404 };
  if (request.status !== "pending") return { code: 409 };
  setStatus(request, "cancelled");
  return { code: 200, request };
}
