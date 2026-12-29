import type { Status } from "./types";

export const STATUS_STYLES: Record<Status, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/10",
  accepted: "bg-indigo-50 text-indigo-700 ring-indigo-600/10",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-500/10",
};
