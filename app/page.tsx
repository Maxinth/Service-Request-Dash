"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/client";
import { useLive } from "../lib/useLive";
import type { User } from "../lib/types";
import Requests from "../components/Requests";
import ProviderMap from "../components/ProviderMap";
import Detail from "../components/Detail";

export default function Dashboard() {
  const [selected, setSelected] = useState<string | null>(null);
  const live = useLive();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<User>("/auth/me") });
  async function signOut() {
    await api("/auth/logout", { method: "POST" });
    location.assign("/login");
  }
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-xl font-semibold">Service requests</h1>
        <p role="status" className={live === "live" ? "text-green-800" : "text-amber-800"}>
          {live === "live" ? "Live updates on" : live === "connecting" ? "Connecting…" : "Connection lost. Reconnecting…"}
        </p>
        <span className="text-sm">{me.data && `${me.data.name} (${me.data.role})`}</span>
        <button className="btn" onClick={signOut}>Sign out</button>
      </header>
      <Requests onOpen={setSelected} />
      <ProviderMap />
      {selected && <Detail id={selected} canCancel={me.data?.role === "admin"} onClose={() => setSelected(null)} />}
    </main>
  );
}
