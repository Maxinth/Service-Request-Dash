"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/client";
import { isStale } from "../lib/sync";
import type { Provider } from "../lib/types";

const COLORS = { available: "#15803d", busy: "#b45309", offline: "#64748b" };
const clamp = (n: number) => Math.min(96, Math.max(4, n));

export default function ProviderMap() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["providers"], queryFn: () => api<Provider[]>("/providers") });
  return (
    <section aria-labelledby="providers-title" className="space-y-2">
      <h2 id="providers-title" className="font-semibold">Providers</h2>
      {isPending && <p>Loading providers…</p>}
      {isError && <p role="alert">Providers could not be loaded. <button className="btn" onClick={() => refetch()}>Retry</button></p>}
      {data && !data.length && <p>No providers are reporting.</p>}
      {data && data.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          <svg viewBox="0 0 100 100" role="img" aria-label="Provider positions; details are listed beside the map" className="w-full rounded border border-slate-300 bg-white">
            {data.map((p) => (
              <g key={p.id} transform={`translate(${clamp((p.lng - 90.35) * 800)} ${clamp(100 - (p.lat - 23.73) * 800)})`} opacity={isStale(p.updatedAt, now) ? 0.4 : 1}>
                <circle r="2" fill={COLORS[p.status]} /><text y="-3" textAnchor="middle" fontSize="3">{p.id}</text>
              </g>
            ))}
          </svg>
          <ul className="divide-y divide-slate-200 text-sm">
            {data.map((p) => (
              <li key={p.id} className="py-2">
                <strong>{p.id}</strong> {p.status}, {p.lat.toFixed(4)}, {p.lng.toFixed(4)}
                <div>Updated {new Date(p.updatedAt).toLocaleTimeString()}{isStale(p.updatedAt, now) && <span className="font-semibold text-amber-800"> (location is stale)</span>}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
