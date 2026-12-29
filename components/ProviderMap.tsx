"use client";
import { useEffect, useState } from "react";
import { MapPin, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/client";
import { isStale } from "../lib/sync";
import type { Provider } from "../lib/types";

const COLORS = { available: "#10b981", busy: "#f59e0b", offline: "#94a3b8" };
const STATUS_STYLES = {
  available: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  busy: "bg-amber-50 text-amber-700 ring-amber-600/10",
  offline: "bg-slate-100 text-slate-600 ring-slate-500/10",
};
const clamp = (n: number) => Math.min(96, Math.max(4, n));

export default function ProviderMap() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<Provider[]>("/providers"),
  });

  return (
    <section
      aria-labelledby="providers-title"
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs font-medium text-slate-400">Field network</p>
          <h2
            id="providers-title"
            className="mt-0.5 font-semibold text-slate-950"
          >
            Providers
          </h2>
        </div>
        {data && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {data.filter((provider) => provider.status !== "offline").length}{" "}
            active
          </span>
        )}
      </div>

      {isPending && (
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-lg bg-slate-100" />
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-16 animate-pulse rounded-lg bg-slate-50"
              />
            ))}
          </div>
        </div>
      )}
      {isError && (
        <div
          role="alert"
          className="m-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          Providers could not be loaded.{" "}
          <button className="btn ml-2" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}
      {data && !data.length && (
        <p className="p-8 text-center text-sm text-slate-500">
          No providers are reporting.
        </p>
      )}

      {data && data.length > 0 && (
        <div className="grid gap-0 md:grid-cols-[minmax(280px,1fr)_minmax(260px,0.8fr)]">
          <div className="m-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <svg
              viewBox="0 0 100 100"
              role="img"
              aria-label="Provider positions; details are listed beside the map"
              className="h-72 w-full rounded-md bg-[radial-gradient(circle_at_center,_rgba(99,102,241,.09),_transparent_55%)]"
            >
              <g stroke="#e2e8f0" strokeWidth=".35">
                {[20, 40, 60, 80].map((n) => (
                  <g key={n} stroke="#e2e8f0" strokeWidth=".35">
                    <line x1={n} y1="0" x2={n} y2="100" />
                    <line x1="0" y1={n} x2="100" y2={n} />
                  </g>
                ))}
              </g>
              {data.map((p) => (
                <g
                  key={p.id}
                  transform={`translate(${clamp((p.lng - 90.35) * 800)} ${clamp(100 - (p.lat - 23.73) * 800)})`}
                  opacity={isStale(p.updatedAt, now) ? 0.45 : 1}
                >
                  <circle r="4" fill={COLORS[p.status]} fillOpacity=".14" />
                  <circle
                    r="2.2"
                    fill={COLORS[p.status]}
                    stroke="white"
                    strokeWidth=".8"
                  />
                  <text
                    y="-5"
                    textAnchor="middle"
                    fontSize="3.4"
                    fill="#334155"
                    fontWeight="600"
                  >
                    {p.id}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <ul className="divide-y divide-slate-100 border-t border-slate-100 md:border-l md:border-t-0">
            {data.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <MapPin className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {p.name || p.id}
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset capitalize ${STATUS_STYLES[p.status]}`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Updated{" "}
                    {new Date(p.updatedAt).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                    {isStale(p.updatedAt, now) && (
                      <span className="ml-1 font-medium text-amber-700">
                        • stale
                      </span>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
