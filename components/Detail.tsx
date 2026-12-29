"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, MapPin, UserRound, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/client";
import type { ServiceRequest } from "../lib/types";
import { STATUS_STYLES } from "../lib/status";

export default function Detail({
  id,
  canCancel,
  onClose,
}: {
  id: string;
  canCancel: boolean;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["request", id],
    queryFn: () => api<ServiceRequest>(`/requests/${id}`),
  });
  const cancel = useMutation({
    mutationFn: () =>
      api<ServiceRequest>(`/requests/${id}/cancel`, { method: "POST" }),
    onSettled: () => {
      setConfirming(false);
      return Promise.all([
        qc.invalidateQueries({ queryKey: ["request", id] }),
        qc.invalidateQueries({ queryKey: ["requests"] }),
      ]);
    },
  });
  const r = q.data;

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="radix-overlay fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm" />
        <Dialog.Content className="radix-content fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 focus:outline-none">
          <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <Dialog.Description className="text-xs font-medium text-slate-400">
                Request details
              </Dialog.Description>
              <Dialog.Title className="mt-1 text-lg font-semibold text-slate-950">
                {id}
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button aria-label="Close" className="icon-btn">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="p-5 sm:p-6">
            {q.isPending && (
              <div className="space-y-3">
                <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-32 animate-pulse rounded-xl bg-slate-50" />
              </div>
            )}
            {q.isError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {q.error.message}{" "}
                <button className="btn ml-2" onClick={() => q.refetch()}>
                  Retry
                </button>
              </div>
            )}

            {r && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                      <UserRound className="h-3.5 w-3.5" /> Customer
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-slate-800">
                      {r.customer}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-medium text-slate-400">Status</p>
                    <span
                      className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset capitalize ${STATUS_STYLES[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs text-slate-400">Pickup</p>
                      <p className="text-sm font-medium text-slate-700">
                        {r.pickup.lat.toFixed(4)}, {r.pickup.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs text-slate-400">Destination</p>
                      <p className="text-sm font-medium text-slate-700">
                        {r.destination.lat.toFixed(4)},{" "}
                        {r.destination.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-slate-400">Provider</dt>
                    <dd className="mt-1 font-medium text-slate-700">
                      {r.providerId ?? "Unassigned"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Created</dt>
                    <dd className="mt-1 font-medium text-slate-700">
                      {new Date(r.createdAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-400">Last updated</dt>
                    <dd className="mt-1 font-medium text-slate-700">
                      {new Date(r.updatedAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {cancel.isError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertTriangle className="h-4 w-4" />
                {cancel.error.message}
              </div>
            )}

            {confirming && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-semibold text-red-900">
                  Cancel this request?
                </p>
                <p className="mt-1 text-xs text-red-700">
                  This action cannot be undone.
                </p>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              {canCancel &&
                r?.status === "pending" &&
                (confirming ? (
                  <>
                    <button
                      className="btn"
                      disabled={cancel.isPending}
                      onClick={() => setConfirming(false)}
                    >
                      Keep request
                    </button>
                    <button
                      className="btn border-red-200 bg-red-600 text-white hover:border-red-700 hover:text-white hover:bg-red-700"
                      disabled={cancel.isPending}
                      onClick={() => cancel.mutate()}
                    >
                      {cancel.isPending
                        ? "Cancelling…"
                        : "Confirm cancellation"}
                    </button>
                  </>
                ) : (
                  <button
                    className="btn text-red-700"
                    onClick={() => setConfirming(true)}
                  >
                    Cancel request
                  </button>
                ))}
              <Dialog.Close asChild>
                <button className="btn">Close</button>
              </Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
