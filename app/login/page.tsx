"use client";
import { useEffect, useState } from "react";
import { Activity, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { api } from "../../lib/client";

export default function Login() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (location.search.includes("expired"))
      setError("Your session ended. Sign in again.");
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: (
            e.currentTarget.elements.namedItem("email") as HTMLInputElement
          ).value,
          password: (
            e.currentTarget.elements.namedItem("password") as HTMLInputElement
          ).value,
        }),
      });
      location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
      <section className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="login-grid absolute inset-0 opacity-30" />
        <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3 text-white">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-950/40">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            Relay Operations
          </span>
        </div>

        <div className="relative max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Operations network online
          </div>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight text-white">
            Keep every service move on track.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-400">
            Coordinate requests, providers, and live field activity from one
            focused workspace.
          </p>
        </div>

        <div className="relative flex items-center gap-2 text-sm text-slate-400">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          Secure operations access
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-white">
              <Activity className="h-5 w-5" />
            </div>
            <span className="font-semibold text-slate-950">
              Relay Operations
            </span>
          </div>

          <div>
            <p className="text-sm font-medium text-indigo-600">Welcome back</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Enter your credentials to open the operations dashboard.
            </p>
          </div>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm font-medium text-slate-700">
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@company.com"
                className="field mt-2 h-11 w-full"
              />
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Password
              <div className="relative mt-2">
                <input
                  aria-label="Password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="field h-11 w-full pr-11"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Conceal text" : "Reveal text"}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="primary-btn h-11 w-full"
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />{" "}
                  Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
