"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/dashboard/LogoutButton";
import {
  ClockIcon,
  FileTextIcon,
  KeyIcon,
  LayoutGridIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { useSessionExpiryTimer } from "@/hooks/useSessionExpiryTimer";
import {
  getAccessiblePages,
  PAGE_DEFINITIONS,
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

function getTimerBadgeClasses(seconds: number): string {
  if (seconds <= 5) {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (seconds <= 10) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-sky-200 bg-sky-50 text-sky-700";
}

function getTimerBarClasses(seconds: number): string {
  if (seconds <= 5) return "bg-red-400";
  if (seconds <= 10) return "bg-amber-400";
  return "bg-gradient-to-r from-sky-400 to-cyan-300";
}

function getRoleBadgeClasses(role: PublicUser["role"]): string {
  if (role === "admin") {
    return "bg-violet-50 text-violet-700 ring-violet-200/80";
  }
  if (role === "manager") {
    return "bg-sky-50 text-sky-700 ring-sky-200/80";
  }
  return "bg-slate-100 text-slate-700 ring-slate-200/80";
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function PageNavigation({
  accessiblePages,
  pathname,
  mobile = false,
}: {
  accessiblePages: ReturnType<typeof getAccessiblePages>;
  pathname: string;
  mobile?: boolean;
}) {
  return (
    <nav
      aria-label="Workspace pages"
      className={
        mobile
          ? "flex gap-2 overflow-x-auto px-4 pb-3 pt-1 sm:px-6"
          : "space-y-1"
      }
    >
      {accessiblePages.map((page) => {
        const Icon = PAGE_ICONS[page.key];
        const isActive =
          page.href === "/dashboard"
            ? pathname === page.href
            : pathname.startsWith(page.href);

        if (mobile) {
          return (
            <Link
              key={page.key}
              href={page.href}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                isActive
                  ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/25"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{page.label}</span>
            </Link>
          );
        }

        return (
          <Link
            key={page.key}
            href={page.href}
            aria-current={isActive ? "page" : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? "bg-white/12 text-white shadow-sm ring-1 ring-white/15"
                : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-sky-400"
              />
            ) : null}
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isActive
                  ? "bg-sky-400/20 text-sky-300"
                  : "bg-white/[0.05] text-slate-400 group-hover:bg-white/10 group-hover:text-sky-200"
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className="truncate">{page.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Clean, responsive workspace shell featuring:
 * - Midnight-navy sidebar matching AuthPortal's night-sky visual identity.
 * - Permission-filtered navigation hiding unauthorized pages.
 * - Live 30-second countdown in both sidebar and sticky header.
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
  const currentPage = PAGE_DEFINITIONS.find((page) =>
    page.href === "/dashboard"
      ? pathname === page.href
      : pathname.startsWith(page.href)
  );
  const { remainingMs, remainingSeconds } = useSessionExpiryTimer({
    expiresAtIso,
    serverNowIso,
    autoRedirect: true,
  });

  const progressPercent = Math.max(0, Math.min(100, (remainingMs / 30000) * 100));

  return (
    <div className="min-h-dvh bg-[#f5f7fb] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] flex-col border-r border-slate-800/80 bg-gradient-to-b from-[#08132d] via-[#0c1d45] to-[#08132d] px-4 py-6 text-white lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-sky-500/25">
            <ShieldCheckIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-bold tracking-tight text-white">
              AuthPortal
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-sky-300/75">
              Security Workspace
            </p>
          </div>
        </div>

        <div className="mt-8 flex-1 overflow-y-auto">
          <p className="mb-2.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Navigation
          </p>
          <PageNavigation
            accessiblePages={accessiblePages}
            pathname={pathname}
          />
        </div>

        {/* Live 30s Session Widget in Sidebar */}
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-sky-200">
              <ClockIcon className="h-3.5 w-3.5" />
              Session timer
            </span>
            <span className="font-mono font-bold tabular-nums text-white">
              {remainingSeconds}s
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-200 ${getTimerBarClasses(remainingSeconds)}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
            Fixed 30s server-enforced session. Refreshing keeps the same expiry.
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-[256px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-sm shadow-sky-500/25 lg:hidden">
                <ShieldCheckIcon className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  {currentPage?.label ?? "Workspace"}
                </h2>
                {currentPage?.description ? (
                  <p className="hidden truncate text-xs text-slate-500 md:block">
                    {currentPage.description}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 font-mono text-xs font-bold tabular-nums sm:px-3 ${getTimerBadgeClasses(remainingSeconds)}`}
                aria-label={`Session expires in ${remainingSeconds} seconds`}
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                <span>{remainingSeconds}s</span>
                <span className="hidden font-sans font-semibold sm:inline">
                  left
                </span>
              </span>

              <div className="hidden items-center gap-2.5 border-l border-slate-200 pl-3 md:flex">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-bold text-white shadow-xs">
                  {getInitials(user.fullName)}
                </div>
                <div className="min-w-0 max-w-40">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {user.fullName}
                  </p>
                  <span
                    className={`mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${getRoleBadgeClasses(user.role)}`}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
              </div>

              <LogoutButton />
            </div>
          </div>

          <div className="lg:hidden">
            <PageNavigation
              accessiblePages={accessiblePages}
              pathname={pathname}
              mobile
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 pb-6 pt-2 text-center text-xs text-slate-400 sm:px-6 lg:px-8">
          AuthPortal · Server-verified 30s session &amp; role-based access control
        </footer>
      </div>
    </div>
  );
}
