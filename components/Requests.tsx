"use client";
import { useEffect, useState } from "react";
import * as Select from "@radix-ui/react-select";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  Search,
  SlidersHorizontal,
  UserX,
  X,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { api } from "../lib/client";
import { STATUSES, type RequestPage, type ServiceRequest } from "../lib/types";
import { STATUS_STYLES } from "../lib/status";

const time = (v: unknown) =>
  new Date(String(v)).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const SEARCH_DEBOUNCE_MS = 300;

const columns: ColumnDef<ServiceRequest>[] = [
  { accessorKey: "id", header: "Request" },
  { accessorKey: "customer", header: "Customer" },
  {
    accessorKey: "providerId",
    header: "Provider",
    cell: (c) => c.getValue<string | null>() ?? "Unassigned",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: (c) => (
      <span
        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset capitalize ${STATUS_STYLES[c.getValue<ServiceRequest["status"]>()]}`}
      >
        {String(c.getValue())}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: (c) => time(c.getValue()),
  },
  {
    accessorKey: "updatedAt",
    header: "Last update",
    cell: (c) => time(c.getValue()),
  },
];

export default function Requests({ onOpen }: { onOpen: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [search]);

  const params = new URLSearchParams({
    search: debouncedSearch,
    status,
    page: String(page),
    sort: sorting[0]?.id ?? "createdAt",
    dir: sorting[0]?.desc === false ? "asc" : "desc",
  }).toString();
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["requests", params],
    queryFn: () => api<RequestPage>(`/requests?${params}`),
    placeholderData: keepPreviousData,
  });
  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    state: { sorting },
    manualSorting: true,
    manualPagination: true,
    onSortingChange: (next) => {
      setSorting(next);
      setPage(1);
    },
    getCoreRowModel: getCoreRowModel(),
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const cardMeta = {
    pending: { icon: Clock3, tone: "text-amber-600 bg-amber-50" },
    accepted: { icon: SlidersHorizontal, tone: "text-indigo-600 bg-indigo-50" },
    completed: { icon: Check, tone: "text-emerald-600 bg-emerald-50" },
    cancelled: { icon: UserX, tone: "text-slate-600 bg-slate-100" },
  } as const;

  return (
    <section aria-label="Requests" className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Operations</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
            Service requests
          </h2>
        </div>
        {data && (
          <p className="text-xs font-medium text-slate-400">
            {data.total} total requests
          </p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATUSES.map((s) => {
          const meta = cardMeta[s];
          const Icon = meta.icon;
          return (
            <button
              type="button"
              key={s}
              onClick={() => {
                setStatus(status === s ? "" : s);
                setPage(1);
              }}
              className={`rounded-xl border p-4 text-left shadow-sm transition ${status === s ? "border-indigo-300 ring-2 ring-indigo-100" : "border-slate-200 bg-white hover:border-slate-300"}`}
            >
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium capitalize text-slate-500">
                  {s}
                </dt>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${meta.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <dd className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">
                {data?.counts[s] ?? "–"}
              </dd>
            </button>
          );
        })}
      </dl>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3 sm:flex-row">
          <div className="relative min-w-0 grow">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Search requests"
              placeholder="Search ID, customer or provider"
              className="field h-10 w-full pl-11 pr-10 text-center"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                }}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Select.Root
            value={status || "all"}
            onValueChange={(value) => {
              setStatus(value === "all" ? "" : value);
              setPage(1);
            }}
          >
            <Select.Trigger
              aria-label="Filter by status"
              className="field flex h-10 min-w-44 items-center justify-between px-3 border-transparent shadow-none focus:border-transparent focus:ring-0 data-[state=open]:border-transparent data-[state=open]:ring-0"
            >
              <Select.Value placeholder="All statuses" />
              <Select.Icon>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content
                position="popper"
                align="start"
                side="bottom"
                sideOffset={6}
                collisionPadding={16}
                className="radix-popover z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border-0 bg-white p-1 shadow-xl shadow-slate-900/10"
              >
                <Select.Viewport>
                  {[
                    { value: "all", label: "All statuses" },
                    ...STATUSES.map((value) => ({
                      value,
                      label: value.charAt(0).toUpperCase() + value.slice(1),
                    })),
                  ].map((item) => (
                    <Select.Item
                      key={item.value}
                      value={item.value}
                      className="relative flex cursor-pointer items-center rounded-md py-2 pl-8 pr-3 text-sm capitalize outline-none border-0 data-[highlighted]:border-0 data-[highlighted]:bg-slate-50"
                    >
                      <Select.ItemIndicator className="absolute left-2">
                        <Check className="h-4 w-4 text-indigo-600" />
                      </Select.ItemIndicator>
                      <Select.ItemText>{item.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </div>

        {isError && (
          <div
            role="alert"
            className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            Requests could not be loaded.{" "}
            <button className="btn ml-2" onClick={() => refetch()}>
              Retry
            </button>
          </div>
        )}
        {isPending && (
          <div className="space-y-3 p-4">
            <div className="h-8 animate-pulse rounded bg-slate-100" />
            <div className="h-12 animate-pulse rounded bg-slate-50" />
            <div className="h-12 animate-pulse rounded bg-slate-50" />
          </div>
        )}

        {data && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    {table.getHeaderGroups()[0].headers.map((h) => (
                      <th
                        key={h.id}
                        className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400"
                        aria-sort={
                          h.column.getIsSorted() === "asc"
                            ? "ascending"
                            : h.column.getIsSorted() === "desc"
                              ? "descending"
                              : "none"
                        }
                      >
                        <button
                          className="inline-flex items-center gap-1"
                          onClick={h.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            h.column.columnDef.header,
                            h.getContext(),
                          )}
                          {h.column.getIsSorted() === "asc" && (
                            <ChevronUp className="h-3 w-3" />
                          )}
                          {h.column.getIsSorted() === "desc" && (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      {row.getVisibleCells().map((c) => (
                        <td key={c.id} className="px-4 py-3.5 text-slate-600">
                          {c.column.id === "id" ? (
                            <button
                              type="button"
                              aria-label={`Open request ${row.original.id}`}
                              onClick={() => onOpen(row.original.id)}
                              className="rounded-sm font-semibold text-indigo-600 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                            >
                              {row.original.id}
                            </button>
                          ) : (
                            flexRender(c.column.columnDef.cell, c.getContext())
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!data.items.length && (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No requests found
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Try clearing the search or status filter.
                </p>
              </div>
            )}

            <nav
              aria-label="Pagination"
              className="flex items-center justify-between border-t border-slate-100 px-4 py-3"
            >
              <p className="text-xs text-slate-400">
                Page {data.page} of {pages}
              </p>
              <div className="flex gap-2">
                <button
                  aria-label="Previous page"
                  className="icon-btn border border-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={
                    isFetching || data.page <= 1 || data.items.length === 0
                  }
                  onClick={() =>
                    setPage((currentPage) => Math.max(1, currentPage - 1))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  aria-label="Next page"
                  className="icon-btn border border-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={
                    isFetching || data.page >= pages || data.items.length === 0
                  }
                  onClick={() =>
                    setPage((currentPage) => Math.min(pages, currentPage + 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </nav>
          </>
        )}
      </div>
    </section>
  );
}
