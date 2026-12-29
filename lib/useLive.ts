"use client";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { applyEvent } from "./sync";
import type { LiveEvent, Provider, ServiceRequest } from "./types";

/** Polls the event feed. After an outage or server restart it refetches all data from the API. */
export function useLive() {
  const qc = useQueryClient();
  const [state, setState] = useState<"connecting" | "live" | "reconnecting">("connecting");
  useEffect(() => {
    let after = 0, lost = false, stopped = false, timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const feed = await api<{ seq: number; events: LiveEvent[] }>(`/events?after=${after}`);
        if (stopped) return;
        if (lost || feed.seq < after) await qc.invalidateQueries();
        else {
          for (const e of feed.events) {
            if (e.type === "provider") qc.setQueryData<Provider[]>(["providers"], (old) => old?.map((p) => applyEvent(p, e)));
            else qc.setQueryData<ServiceRequest>(["request", e.entityId], (old) => old && applyEvent(old, e));
          }
          // Filters, counts and page membership are decided by the server.
          if (feed.events.some((e) => e.type === "request")) await qc.invalidateQueries({ queryKey: ["requests"] });
        }
        after = feed.seq; lost = false; setState("live");
      } catch {
        lost = true; setState("reconnecting");
      }
      if (!stopped) timer = setTimeout(poll, 2000);
    }
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [qc]);
  return state;
}
