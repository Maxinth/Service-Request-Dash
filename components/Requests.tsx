"use client";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
import { api } from "../lib/client";
import { STATUSES, type RequestPage, type ServiceRequest } from "../lib/types";

const time = (v: unknown) => new Date(String(v)).toLocaleString();
const columns: ColumnDef<ServiceRequest>[] = [
  { accessorKey: "id", header: "Request" },
  { accessorKey: "customer", header: "Customer" },
  { accessorKey: "providerId", header: "Provider", cell: (c) => c.getValue<string | null>() ?? "Unassigned" },
  { accessorKey: "status", header: "Status" },
  { accessorKey: "createdAt", header: "Created", cell: (c) => time(c.getValue()) },
  { accessorKey: "updatedAt", header: "Last update", cell: (c) => time(c.getValue()) },
];

export default function Requests({ onOpen }: { onOpen: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const params = new URLSearchParams({ search, status, page: String(page), sort: sorting[0]?.id ?? "createdAt", dir: sorting[0]?.desc === false ? "asc" : "desc" }).toString();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["requests", params], queryFn: () => api<RequestPage>(`/requests?${params}`), placeholderData: keepPreviousData,
  });
  const table = useReactTable({
    data: data?.items ?? [], columns, state: { sorting }, manualSorting: true, manualPagination: true,
    onSortingChange: (next) => { setSorting(next); setPage(1); }, getCoreRowModel: getCoreRowModel(),
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <section aria-label="Requests" className="space-y-3">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded border border-slate-300 bg-slate-300 sm:grid-cols-4">
        {STATUSES.map((s) => (
          <div key={s} className="bg-white p-3"><dt className="text-sm capitalize">{s}</dt><dd className="text-2xl font-semibold tabular-nums">{data?.counts[s] ?? "–"}</dd></div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <input aria-label="Search requests" placeholder="Search ID, customer or provider" className="field grow" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Filter by status" className="field" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {isError && <p role="alert" className="text-red-700">Requests could not be loaded. <button className="btn" onClick={() => refetch()}>Retry</button></p>}
      {isPending && <p>Loading requests…</p>}
      {data && (
        <div className="overflow-x-auto rounded border border-slate-300 bg-white">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead>{table.getHeaderGroups().map((g) => (
              <tr key={g.id}>{g.headers.map((h) => (
                <th key={h.id} className="p-2" aria-sort={h.column.getIsSorted() === "asc" ? "ascending" : h.column.getIsSorted() === "desc" ? "descending" : "none"}>
                  <button onClick={h.column.getToggleSortingHandler()}>
                    {flexRender(h.column.columnDef.header, h.getContext())}{{ asc: " ↑", desc: " ↓" }[h.column.getIsSorted() as string]}
                  </button>
                </th>
              ))}</tr>
            ))}</thead>
            <tbody>{table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-200">{row.getVisibleCells().map((c) => (
                <td key={c.id} className="p-2">
                  {c.column.id === "id"
                    ? <button className="text-blue-800 underline" onClick={() => onOpen(row.original.id)}>{row.original.id}</button>
                    : flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}</tr>
            ))}</tbody>
          </table>
          {!data.items.length && <p className="p-4">No requests match. Clear the search or status filter.</p>}
        </div>
      )}
      <nav aria-label="Pagination" className="flex items-center gap-3 text-sm">
        <button className="btn" disabled={page <= 1} onClick={() => setPage((data?.page ?? page) - 1)}>Previous</button>
        <span>Page {data?.page ?? 1} of {pages}</span>
        <button className="btn" disabled={(data?.page ?? 1) >= pages} onClick={() => setPage((data?.page ?? page) + 1)}>Next</button>
      </nav>
    </section>
  );
}
