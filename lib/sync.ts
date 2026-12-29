import type { LiveEvent } from "./types";

/** Applies an event only if it is newer than the entity. Duplicates and late events are ignored. */
export function applyEvent<T extends { id: string; seq: number; updatedAt: string }>(entity: T, event: LiveEvent): T {
  if (event.entityId !== entity.id || event.seq <= entity.seq) return entity;
  return { ...entity, ...event.changes, seq: event.seq, updatedAt: event.at };
}
export const STALE_MS = 15_000;
export const isStale = (updatedAt: string, now: number) => now - Date.parse(updatedAt) > STALE_MS;
