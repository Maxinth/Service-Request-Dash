export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, init);
  if (res.ok) return res.json();
  if (res.status === 401 && path !== "/auth/login") window.location.assign("/login?expired=1");
  const body = await res.json().catch(() => ({}));
  throw new ApiError(res.status, body.message ?? "Request failed");
}
