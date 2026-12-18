"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { LogoutButton } from "@/components/dashboard/LogoutButton";
import { Starfield } from "@/components/effects/Starfield";
import {
  ClockIcon,
  FileTextIcon,
  KeyIcon,
  LayoutGridIcon,
  SettingsIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { useSessionExpiryTimer } from "@/hooks/useSessionExpiryTimer";
import {
  getAccessiblePages,
  type PageKey,
  type PagePermissionsMap,
  ROLE_LABELS,
} from "@/lib/permissions";
import type { PublicUser } from "@/types/user";

interface DashboardShellProps {
  user: PublicUser;
  permissions: PagePermissionsMap;
  expiresAtIso: string;
  serverNowIso: string;
  children: ReactNode;
}

const PAGE_ICONS: Record<PageKey, typeof LayoutGridIcon> = {
  dashboard: LayoutGridIcon,
  users: UsersIcon,
  reports: FileTextIcon,
  settings: SettingsIcon,
  permissions: KeyIcon,
};

function getTimerPillClasses(seconds: number): string {
  if (seconds <= 5) return "border-red-200 bg-red-50 text-red-700";
  if (seconds <= 10) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-sky-200 bg-sky-50 text-sky-700";
}

/**
 * Shared protected workspace shell:
 * - Shows only pages the user holds `view` permission for.
 * - Runs the synchronized 30-second session expiry timer across every subpage.
 */
export function DashboardShell({
  user,
  permissions,
  expiresAtIso,
  serverNowIso,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const accessiblePages = getAccessiblePages(permissions);
  const { remainingSeconds } = useSessionExpiryTimer({
    expiresAtIso,
    serverNowIso,
    autoRedirect: true,
  });

  return (
    <div className="relative flex min-h-dvh items-start justify-center overflow-x-clip overflow-y-auto bg-gradient-to-br from-[#081536] via-[#0d2260] to-[#0a1a4a] px-3.5 py-5 sm:px-6 sm:py-8 lg:py-10">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <div className="absolute -bottom-48 -right-32 h-[40rem] w-[40rem] rounded-full bg-sky-400/40 blur-[140px]" />
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-blue-600/30 blur-[140px]" />
        <Starfield className="absolute inset-0" />
      </div>

      <div className="relative z-10 w-full max-w-6xl animate-fade-in-up overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-20px_rgba(2,6,23,0.7)] ring-1 ring-white/10 sm:rounded-3xl">
        <header className="border-b border-slate-100 px-4 py-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <BrandMark />
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${getTimerPillClasses(remainingSeconds)}`}
              >
                <ClockIcon className="h-3.5 w-3.5" />
                {remainingSeconds}s left
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="hidden items-center gap-2 text-right sm:flex">
                <span className="max-w-[160px] truncate text-sm font-medium text-slate-700">
                  {user.fullName}
                </span>
                <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
              <LogoutButton />
            </div>
          </div>

          {accessiblePages.length > 0 ? (
            <nav
              aria-label="Workspace pages"
              className="mt-4 flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
            >
              {accessiblePages.map((page) => {
                const Icon = PAGE_ICONS[page.key];
                const isActive =
                  page.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(page.href);

                return (
                  <Link
                    key={page.key}
                    href={page.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25"
                        : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{page.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </header>

        <main className="p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
