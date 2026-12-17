import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand/BrandMark";
import { LogoutButton } from "@/components/dashboard/LogoutButton";
import { SessionCountdown } from "@/components/dashboard/SessionCountdown";
import { Starfield } from "@/components/effects/Starfield";
import { ClockIcon, KeyIcon, ShieldCheckIcon } from "@/components/ui/icons";
import {
  getCurrentSession,
  hasSessionCookie,
  serializeSessionInfo,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Protected account overview with 30-second server session.",
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function DashboardPage() {
  const hadCookie = await hasSessionCookie();
  const session = await getCurrentSession();

  if (!session) {
    redirect(hadCookie ? "/login?expired=1" : "/login");
  }

  const info = serializeSessionInfo(session);
  const { user } = session;

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-x-clip overflow-y-auto bg-gradient-to-br from-[#081536] via-[#0d2260] to-[#0a1a4a] px-3.5 py-5 sm:px-6 sm:py-8 lg:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -bottom-48 -right-32 h-[40rem] w-[40rem] rounded-full bg-sky-400/40 blur-[140px]" />
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-blue-600/30 blur-[140px]" />
        <Starfield className="absolute inset-0" />
      </div>

      <main className="relative z-10 w-full max-w-md animate-fade-in-up overflow-hidden rounded-2xl bg-white p-5 shadow-[0_30px_80px_-20px_rgba(2,6,23,0.7)] ring-1 ring-white/10 sm:max-w-xl sm:rounded-3xl sm:p-8 lg:max-w-2xl lg:p-10">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5 sm:pb-6">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <BrandMark />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Active session
            </span>
          </div>

          <LogoutButton />
        </header>

        <section className="mt-5 flex items-center gap-3.5 sm:mt-6 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-sm font-semibold text-white shadow-md shadow-sky-500/25 sm:h-14 sm:w-14 sm:text-base">
            {getInitials(user.fullName)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                {user.fullName}
              </h1>
              <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                {user.role}
              </span>
            </div>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
          </div>
        </section>

        <section className="mt-5 sm:mt-6">
          <SessionCountdown
            expiresAtIso={info.expiresAt}
            serverNowIso={info.serverNow}
            createdAtIso={info.createdAt}
            durationSeconds={info.durationSeconds}
          />
        </section>

        <footer className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:mt-6 sm:grid-cols-3 sm:gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:bg-transparent sm:p-0">
            <ShieldCheckIcon className="h-4 w-4 shrink-0 text-sky-500" />
            <span>HttpOnly signed cookie</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:bg-transparent sm:p-0">
            <KeyIcon className="h-4 w-4 shrink-0 text-sky-500" />
            <span>Server-side session store</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:bg-transparent sm:p-0">
            <ClockIcon className="h-4 w-4 shrink-0 text-sky-500" />
            <span>Fixed 30s expiration</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
