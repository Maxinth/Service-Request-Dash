"use client";
import { useEffect, useState } from "react";
import { api } from "../../lib/client";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (location.search.includes("expired")) setError("Your session ended. Sign in again."); }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      await api("/auth/login", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
      location.assign("/");
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <main className="mx-auto mt-24 max-w-xs px-4">
      <h1 className="mb-4 text-xl font-semibold">Sign in to operations</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">Email<input name="email" type="email" required className="field" /></label>
        <label className="flex flex-col gap-1 text-sm">Password<input name="password" type="password" required className="field" /></label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
