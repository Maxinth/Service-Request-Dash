"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/client";
import type { ServiceRequest } from "../lib/types";

export default function Detail({ id, canCancel, onClose }: { id: string; canCancel: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  const qc = useQueryClient();
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const q = useQuery({ queryKey: ["request", id], queryFn: () => api<ServiceRequest>(`/requests/${id}`) });
  const cancel = useMutation({
    mutationFn: () => api<ServiceRequest>(`/requests/${id}/cancel`, { method: "POST" }),
    // Refresh after failures too: a 409 means our copy is out of date.
    onSettled: () => { setConfirming(false); return Promise.all([qc.invalidateQueries({ queryKey: ["request", id] }), qc.invalidateQueries({ queryKey: ["requests"] })]); },
  });
  const r = q.data;
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="detail-title" className="w-full max-w-md rounded p-5 backdrop:bg-slate-900/50">
      <h2 id="detail-title" className="mb-3 text-lg font-semibold">{id}</h2>
      {q.isPending && <p>Loading request…</p>}
      {q.isError && <p role="alert">{q.error.message} <button className="btn" onClick={() => q.refetch()}>Retry</button></p>}
      {r && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {Object.entries({
            Customer: r.customer, Status: r.status, Provider: r.providerId ?? "Unassigned",
            Pickup: `${r.pickup.lat.toFixed(4)}, ${r.pickup.lng.toFixed(4)}`,
            Destination: `${r.destination.lat.toFixed(4)}, ${r.destination.lng.toFixed(4)}`,
            Created: new Date(r.createdAt).toLocaleString(), Updated: new Date(r.updatedAt).toLocaleString(),
          }).map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-600">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      {cancel.isError && <p role="alert" className="mt-3 text-red-700">{cancel.error.message}</p>}
      <div className="mt-5 flex justify-end gap-2">
        {canCancel && r?.status === "pending" && (confirming ? (
          <>
            <button className="btn" disabled={cancel.isPending} onClick={() => setConfirming(false)}>Keep request</button>
            <button className="btn border-red-700 text-red-700" disabled={cancel.isPending} onClick={() => cancel.mutate()}>{cancel.isPending ? "Cancelling…" : "Confirm cancellation"}</button>
          </>
        ) : <button className="btn" onClick={() => setConfirming(true)}>Cancel request</button>)}
        <button className="btn" onClick={() => ref.current?.close()}>Close</button>
      </div>
    </dialog>
  );
}
