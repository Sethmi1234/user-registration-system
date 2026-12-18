import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/dashboard/AccessDenied";
import { SessionCountdown } from "@/components/dashboard/SessionCountdown";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  KeyIcon,
  LayoutGridIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { requirePageView } from "@/lib/authorization";
import {
  getAccessiblePages,
  PAGE_DEFINITIONS,
  type PageKey,
  PERMISSION_ACTIONS,
  ROLE_LABELS,
} from "@/lib/permissions";
import { serializeSessionInfo } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Protected account overview with 30-second session and privileges.",
};

const PAGE_STYLES: Record<
  PageKey,
  { icon: typeof LayoutGridIcon; tile: string; chip: string }
> = {
  dashboard: {
    icon: LayoutGridIcon,
    tile: "bg-sky-50 text-sky-600 ring-sky-100",
    chip: "bg-sky-50 text-sky-700",
  },
  users: {
    icon: UsersIcon,
    tile: "bg-blue-50 text-blue-600 ring-blue-100",
    chip: "bg-blue-50 text-blue-700",
  },
  reports: {
    icon: FileTextIcon,
    tile: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    chip: "bg-emerald-50 text-emerald-700",
  },
  settings: {
    icon: SettingsIcon,
    tile: "bg-amber-50 text-amber-600 ring-amber-100",
    chip: "bg-amber-50 text-amber-800",
  },
  permissions: {
    icon: KeyIcon,
    tile: "bg-violet-50 text-violet-600 ring-violet-100",
    chip: "bg-violet-50 text-violet-700",
  },
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function DashboardPage() {
  const { session, allowed } = await requirePageView("dashboard");
  if (!allowed) return <AccessDenied pageLabel="Dashboard" />;

  const info = serializeSessionInfo(session);
  const { user, permissions } = session;
  const accessibleSubPages = getAccessiblePages(permissions).filter(
    (page) => page.key !== "dashboard"
  );
  const totalPagesCount = PAGE_DEFINITIONS.length;
  const enabledPagesCount = accessibleSubPages.length + 1;
  const activePermissionCount = PAGE_DEFINITIONS.reduce(
    (count, page) =>
      count +
      PERMISSION_ACTIONS.filter((action) => permissions[page.key][action])
        .length,
    0
  );
  const firstName = user.fullName.trim().split(/\s+/)[0] || "there";

  return (
    <div className="space-y-6">
      {/* Row 1: Hero Account Card + Live 30s Session Countdown side-by-side */}
      <section className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#081536] via-[#0e265c] to-[#0f4c8a] p-6 text-white shadow-lg shadow-slate-900/10 sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl"
          />

          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lg font-bold text-white ring-1 ring-white/25 backdrop-blur-sm">
                {getInitials(user.fullName)}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                  Authenticated Account
                </p>
                <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Welcome back, {firstName}
                </h1>
                <p className="mt-0.5 truncate text-sm text-sky-100/80">
                  {user.email}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          <div className="relative mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
            <div className="rounded-xl bg-white/[0.08] px-3.5 py-2.5 ring-1 ring-white/10">
              <p className="text-[11px] font-medium text-sky-200/80">Pages</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-white sm:text-xl">
                {enabledPagesCount}
                <span className="text-xs font-normal text-sky-200/70">
                  /{totalPagesCount}
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.08] px-3.5 py-2.5 ring-1 ring-white/10">
              <p className="text-[11px] font-medium text-sky-200/80">
                Permissions
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-white sm:text-xl">
                {activePermissionCount}
                <span className="text-xs font-normal text-sky-200/70">/20</span>
              </p>
            </div>
            <div className="rounded-xl bg-white/[0.08] px-3.5 py-2.5 ring-1 ring-white/10">
              <p className="text-[11px] font-medium text-sky-200/80">Access</p>
              <p className="mt-0.5 truncate text-base font-bold text-white sm:text-lg">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
        </div>

        <SessionCountdown
          expiresAtIso={info.expiresAt}
          serverNowIso={info.serverNow}
          createdAtIso={info.createdAt}
          durationSeconds={info.durationSeconds}
        />
      </section>

      {/* Row 2: Authorized Workspace Pages */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Authorized Workspaces
            </h2>
            <p className="text-xs text-slate-500">
              Only pages where your account holds View permission appear below.
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
            {enabledPagesCount} of {totalPagesCount} unlocked
          </span>
        </div>

        {accessibleSubPages.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 sm:flex-row sm:items-center">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <KeyIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Dashboard-only access
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                Your current role ({ROLE_LABELS[user.role]}) only grants access
                to the Dashboard overview. An Administrator can grant additional
                pages or assign a Permission Group at any time.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {accessibleSubPages.map((page) => {
              const style = PAGE_STYLES[page.key];
              const Icon = style.icon;
              const actions = PERMISSION_ACTIONS.filter(
                (action) => permissions[page.key][action]
              );

              return (
                <Link
                  key={page.key}
                  href={page.href}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/[0.02] transition-all hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md hover:shadow-sky-900/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500/15"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${style.tile}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <ArrowRightIcon className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-sky-600" />
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-slate-900 group-hover:text-sky-700">
                      {page.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {page.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                    {actions.map((action) => (
                      <span
                        key={action}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style.chip}`}
                      >
                        {action}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Row 3: Effective Permissions Matrix + Compact Security Strip */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm shadow-slate-900/[0.02]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Effective Page Permissions
            </h2>
            <p className="text-xs text-slate-500">
              Evaluated live on the server from your role, groups, and overrides.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            Live enforcement
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3 sm:px-6">Page</th>
                {PERMISSION_ACTIONS.map((action) => (
                  <th key={action} className="px-3 py-3 text-center">
                    {action}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PAGE_DEFINITIONS.map((page) => {
                const Icon = PAGE_STYLES[page.key].icon;
                return (
                  <tr
                    key={page.key}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-slate-400" />
                        <span className="font-medium text-slate-800">
                          {page.label}
                        </span>
                      </div>
                    </td>
                    {PERMISSION_ACTIONS.map((action) => {
                      const isAllowed = permissions[page.key][action];
                      return (
                        <td key={action} className="px-3 py-3.5 text-center">
                          {isAllowed ? (
                            <span
                              aria-label="Allowed"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
                            >
                              <CheckIcon className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <span
                              aria-label="Not allowed"
                              className="text-sm font-medium text-slate-300"
                            >
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-sky-600" />
            HttpOnly signed cookie
          </span>
          <span className="inline-flex items-center gap-1.5">
            <KeyIcon className="h-3.5 w-3.5 text-sky-600" />
            Backend API permission checks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5 text-sky-600" />
            Fixed 30s session expiration
          </span>
        </div>
      </section>
    </div>
  );
}
