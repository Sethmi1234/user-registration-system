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

function getTimerClasses(seconds: number): string {
  if (seconds <= 5) return "border-red-200 bg-red-50 text-red-700";
  if (seconds <= 10) return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-sky-200 bg-sky-50 text-sky-800";
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return (parts.length === 1
    ? parts[0].slice(0, 2)
    : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
      className={mobile ? "flex gap-2 overflow-x-auto px-4 pb-3 sm:px-6" : "space-y-1.5"}
    >
      {accessiblePages.map((page) => {
        const Icon = PAGE_ICONS[page.key];
        const isActive = page.href === "/dashboard"
          ? pathname === page.href
          : pathname.startsWith(page.href);
        const linkClasses = mobile
          ? "inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors " +
            (isActive
              ? "bg-blue-600 text-white shadow-sm shadow-blue-900/15"
              : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900")
          : "group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all " +
            (isActive
              ? "bg-blue-600 text-white shadow-lg shadow-blue-950/20"
              : "text-slate-300 hover:bg-white/10 hover:text-white");
        const iconClasses = mobile
          ? "flex h-5 w-5 items-center justify-center"
          : "flex h-8 w-8 items-center justify-center rounded-lg " +
            (isActive
              ? "bg-white/15 text-white"
              : "bg-white/5 text-slate-400 group-hover:text-sky-200");

        return (
          <Link
            key={page.key}
            href={page.href}
            aria-current={isActive ? "page" : undefined}
            className={linkClasses}
          >
            <span className={iconClasses}><Icon className="h-4 w-4" /></span>
            <span>{page.label}</span>
            {!mobile && isActive ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sky-200" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

/** Clear workspace frame with a persistent, permission-filtered sidebar. */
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
    page.href === "/dashboard" ? pathname === page.href : pathname.startsWith(page.href)
  );
  const { remainingSeconds } = useSessionExpiryTimer({
    expiresAtIso,
    serverNowIso,
    autoRedirect: true,
  });

  return (
    <div className="min-h-dvh bg-[#f3f6fb] text-slate-900">
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,_rgba(147,197,253,0.22),_transparent_70%)]" />

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-[#101b36] px-5 py-6 text-white shadow-xl shadow-slate-900/10 lg:flex">
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-lg shadow-blue-950/30">
            <ShieldCheckIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-tight">AuthPortal</p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Secure workspace</p>
          </div>
        </div>
        <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
        <PageNavigation accessiblePages={accessiblePages} pathname={pathname} />
        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <div className="flex items-center gap-2 text-sky-200">
            <ShieldCheckIcon className="h-4 w-4" />
            <span className="text-xs font-semibold">Protected session</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">Your session expires automatically after 30 seconds.</p>
        </div>
      </aside>

      <div className="relative min-h-dvh min-w-0 lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5 sm:px-6 lg:px-8 lg:py-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-md shadow-blue-500/20 lg:hidden">
                <ShieldCheckIcon className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 sm:block">Secure workspace</p>
                <h2 className="truncate text-base font-bold tracking-tight text-slate-900 sm:mt-0.5 sm:text-lg">{currentPage?.label ?? "Workspace"}</h2>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span
                className={"inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold tabular-nums sm:px-3 " + getTimerClasses(remainingSeconds)}
                aria-label={"Session expires in " + remainingSeconds + " seconds"}
              >
                <ClockIcon className="h-3.5 w-3.5" />
                <span>{remainingSeconds}s</span>
                <span className="hidden sm:inline">remaining</span>
              </span>
              <div className="hidden h-9 items-center gap-2.5 border-l border-slate-200 pl-3 sm:flex lg:pl-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">{getInitials(user.fullName)}</div>
                <div className="max-w-44">
                  <p className="truncate text-xs font-semibold text-slate-800">{user.fullName}</p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{ROLE_LABELS[user.role]}</p>
                </div>
              </div>
              <LogoutButton />
            </div>
          </div>
          <div className="lg:hidden">
            <PageNavigation accessiblePages={accessiblePages} pathname={pathname} mobile />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">{children}</main>
        <footer className="mx-auto max-w-[1600px] px-4 pb-6 text-center text-[11px] font-medium text-slate-400 sm:px-6 lg:px-8">
          AuthPortal <span aria-hidden="true">·</span> Access is checked on the server
        </footer>
      </div>
    </div>
  );
}
