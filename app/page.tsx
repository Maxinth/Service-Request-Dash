"use client";
import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Activity,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Settings,
  UserRound,
} from "lucide-react";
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
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<User>("/auth/me"),
  });

  async function signOut() {
    await api("/auth/logout", { method: "POST" });
    location.assign("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[236px] border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-[72px] items-center gap-3 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight text-slate-950">
              Relay
            </p>
            <p className="text-xs text-slate-400">Operations</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4" aria-label="Primary navigation">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <button className="flex w-full items-center gap-3 rounded-lg bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-700">
            <LayoutDashboard className="h-4 w-4" /> Overview
          </button>
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span
                className={`h-2 w-2 rounded-full ${live === "live" ? "bg-emerald-500 status-pulse" : "bg-amber-500"}`}
              />
              {live === "live"
                ? "All systems live"
                : live === "connecting"
                  ? "Connecting"
                  : "Reconnecting"}
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[236px]">
        <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white lg:hidden">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">
                Operations workspace
              </p>
              <h1 className="text-base font-semibold text-slate-950">
                Service overview
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 sm:flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${live === "live" ? "bg-emerald-500 status-pulse" : "bg-amber-500"}`}
              />
              {live === "live"
                ? "Live updates"
                : live === "connecting"
                  ? "Connecting"
                  : "Offline"}
            </div>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition hover:bg-slate-50"
                  aria-label="Open account menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700">
                    {me.data?.name?.charAt(0).toUpperCase() ?? (
                      <UserRound className="h-4 w-4" />
                    )}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-32 truncate text-xs font-semibold text-slate-800">
                      {me.data?.name ?? "Account"}
                    </span>
                    <span className="block text-[11px] capitalize text-slate-400">
                      {me.data?.role ?? "Member"}
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  collisionPadding={16}
                  className="radix-popover z-50 min-w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
                >
                  <DropdownMenu.Label className="px-2 py-2 text-xs text-slate-400">
                    {me.data?.name ?? "Operations account"}
                  </DropdownMenu.Label>
                  <DropdownMenu.Separator className="my-1 h-px bg-slate-100" />
                  <DropdownMenu.Item className="flex cursor-default items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-700 outline-none data-[highlighted]:bg-slate-50">
                    <Settings className="h-4 w-4 text-slate-400" /> Account
                    settings
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    onSelect={signOut}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm text-red-600 outline-none data-[highlighted]:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
          <Requests onOpen={setSelected} />
          <ProviderMap />
        </div>
      </div>

      {selected && (
        <Detail
          id={selected}
          canCancel={me.data?.role === "admin"}
          onClose={() => setSelected(null)}
        />
      )}
    </main>
  );
}
