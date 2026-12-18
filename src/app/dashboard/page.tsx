import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/dashboard/AccessDenied";
import { SessionCountdown } from "@/components/dashboard/SessionCountdown";
import { ArrowRightIcon, CheckIcon, ClockIcon, KeyIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { requirePageView } from "@/lib/authorization";
import {
  getAccessiblePages,
  PAGE_DEFINITIONS,
  PERMISSION_ACTIONS,
  ROLE_LABELS,
} from "@/lib/permissions";
import { serializeSessionInfo } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Protected account overview with 30-second session and privileges.",
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function DashboardPage() {
  const { session, allowed } = await requirePageView("dashboard");
  if (!allowed) {
    return <AccessDenied pageLabel="Dashboard" />;
  }

  const info = serializeSessionInfo(session);
  const { user, permissions } = session;
  const accessiblePages = getAccessiblePages(permissions).filter(
    (page) => page.key !== "dashboard"
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-3.5 sm:gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-sm font-semibold text-white shadow-md shadow-sky-500/25 sm:h-14 sm:w-14 sm:text-base">
          {getInitials(user.fullName)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              {user.fullName}
            </h1>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
              {ROLE_LABELS[user.role]}
            </span>
          </div>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
        </div>
      </section>

      <SessionCountdown
        expiresAtIso={info.expiresAt}
        serverNowIso={info.serverNow}
        createdAtIso={info.createdAt}
        durationSeconds={info.durationSeconds}
      />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Authorized Pages
          </h2>
          <span className="text-xs text-slate-500">
            Showing only pages you can view
          </span>
        </div>

        {accessiblePages.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-sm text-slate-600">
            You currently only have access to the Dashboard overview. Contact an
            Administrator to request access to Users, Reports, Settings, or
            Permissions.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {accessiblePages.map((page) => (
              <Link
                key={page.key}
                href={page.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:border-sky-300 hover:shadow-md hover:shadow-sky-500/10"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900 group-hover:text-sky-700">
                      {page.label}
                    </h3>
                    <ArrowRightIcon className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    {page.description}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {PERMISSION_ACTIONS.filter(
                    (action) => permissions[page.key][action]
                  ).map((action) => (
                    <span
                      key={action}
                      className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700"
                    >
                      {action}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Your Effective Page Permissions
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Page</th>
                {PERMISSION_ACTIONS.map((action) => (
                  <th key={action} className="px-4 py-3 text-center">
                    {action}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {PAGE_DEFINITIONS.map((page) => (
                <tr key={page.key} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {page.label}
                  </td>
                  {PERMISSION_ACTIONS.map((action) => {
                    const isAllowed = permissions[page.key][action];
                    return (
                      <td key={action} className="px-4 py-3 text-center">
                        {isAllowed ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckIcon className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:grid-cols-3 sm:gap-3">
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:bg-transparent sm:p-0">
          <ShieldCheckIcon className="h-4 w-4 shrink-0 text-sky-500" />
          <span>HttpOnly signed cookie</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:bg-transparent sm:p-0">
          <KeyIcon className="h-4 w-4 shrink-0 text-sky-500" />
          <span>Live server-enforced privileges</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 sm:bg-transparent sm:p-0">
          <ClockIcon className="h-4 w-4 shrink-0 text-sky-500" />
          <span>Fixed 30s expiration</span>
        </div>
      </footer>
    </div>
  );
}
