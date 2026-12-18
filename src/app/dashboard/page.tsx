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
  PERMISSION_ACTIONS,
  ROLE_LABELS,
  type PageKey,
} from "@/lib/permissions";
import { serializeSessionInfo } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Protected account overview with session and privilege details.",
};

const PAGE_ICONS: Record<PageKey, typeof LayoutGridIcon> = {
  dashboard: LayoutGridIcon,
  users: UsersIcon,
  reports: FileTextIcon,
  settings: SettingsIcon,
  permissions: KeyIcon,
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default async function DashboardPage() {
  const { session, allowed } = await requirePageView("dashboard");
  if (!allowed) return <AccessDenied pageLabel="Dashboard" />;

  const info = serializeSessionInfo(session);
  const { user, permissions } = session;
  const accessiblePages = getAccessiblePages(permissions).filter(
    (page) => page.key !== "dashboard"
  );
  const activePermissionCount = PAGE_DEFINITIONS.reduce(
    (count, page) =>
      count + PERMISSION_ACTIONS.filter((action) => permissions[page.key][action]).length,
    0
  );
  const firstName = user.fullName.trim().split(/\s+/)[0] || "there";
  const stats = [
    {
      label: "Pages available",
      value: accessiblePages.length + 1,
      detail: "Including your dashboard",
      icon: LayoutGridIcon,
      tone: "bg-blue-50 text-blue-700 ring-blue-100",
    },
    {
      label: "Active permissions",
      value: activePermissionCount,
      detail: "Effective access rules",
      icon: KeyIcon,
      tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    },
    {
      label: "Account role",
      value: ROLE_LABELS[user.role],
      detail: "Assigned by an administrator",
      icon: ShieldCheckIcon,
      tone: "bg-violet-50 text-violet-700 ring-violet-100",
    },
    {
      label: "Session policy",
      value: "30 sec",
      detail: "Fixed server-side expiry",
      icon: ClockIcon,
      tone: "bg-amber-50 text-amber-800 ring-amber-100",
    },
  ];

  return (
    <div className="space-y-7 sm:space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#132344] via-[#17386d] to-[#1266a4] p-5 text-white shadow-xl shadow-blue-950/10 sm:p-8">
        <div aria-hidden="true" className="absolute -right-14 -top-20 h-64 w-64 rounded-full border-[36px] border-white/[0.06]" />
        <div aria-hidden="true" className="absolute -bottom-28 right-36 h-56 w-56 rounded-full bg-sky-300/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lg font-bold ring-1 ring-white/20 backdrop-blur-sm sm:h-16 sm:w-16">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-200">Your account overview</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {firstName}</h1>
              <p className="mt-1 truncate text-sm text-blue-100/85">
                {user.fullName} <span className="px-1 text-white/40">·</span> {user.email}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgba(110,231,183,0.16)]" />
            {ROLE_LABELS[user.role]} account
          </span>
        </div>
      </section>

      <section aria-label="Account summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, tone }) => (
          <article key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.025] sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-600">{label}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{value}</p>
              </div>
              <span className={"flex h-10 w-10 items-center justify-center rounded-xl ring-1 " + tone}>
                <Icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600">{detail}</p>
          </article>
        ))}
      </section>

      <SessionCountdown
        expiresAtIso={info.expiresAt}
        serverNowIso={info.serverNow}
        createdAtIso={info.createdAt}
        durationSeconds={info.durationSeconds}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Navigation</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-950">Pages available to you</h2>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
            {accessiblePages.length + 1} page{accessiblePages.length === 0 ? "" : "s"} enabled
          </span>
        </div>

        {accessiblePages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm leading-relaxed text-slate-700">
            You currently have access to the Dashboard only. Contact an Administrator to request access to other pages.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {accessiblePages.map((page, index) => {
              const Icon = PAGE_ICONS[page.key];
              const actions = PERMISSION_ACTIONS.filter((action) => permissions[page.key][action]);
              const tileTone = index % 2 === 0
                ? "bg-blue-50 text-blue-700"
                : "bg-cyan-50 text-cyan-800";
              return (
                <Link
                  key={page.key}
                  href={page.href}
                  className="group flex min-h-48 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025] transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className={"flex h-11 w-11 items-center justify-center rounded-xl " + tileTone}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <ArrowRightIcon className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-700" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-950 group-hover:text-blue-800">{page.label}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{page.description}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {actions.map((action) => (
                      <span key={action} className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-800">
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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.025]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Access summary</p>
            <h2 className="mt-1 text-lg font-bold text-slate-950">Effective page permissions</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <ShieldCheckIcon className="h-4 w-4 text-emerald-600" /> Updated on every request
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th className="px-5 py-3.5 sm:px-6">Page</th>
                {PERMISSION_ACTIONS.map((action) => <th key={action} className="px-3 py-3.5 text-center">{action}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PAGE_DEFINITIONS.map((page) => (
                <tr key={page.key} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-semibold text-slate-800 sm:px-6">{page.label}</td>
                  {PERMISSION_ACTIONS.map((action) => {
                    const allowedAction = permissions[page.key][action];
                    const accessTone = allowedAction
                      ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                      : "bg-slate-100 text-slate-600 ring-slate-200";
                    return (
                      <td key={action} className="px-3 py-3.5 text-center">
                        <span className={"inline-flex min-w-[3.5rem] items-center justify-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 " + accessTone}>
                          {allowedAction ? <CheckIcon className="h-3 w-3" /> : null}
                          {allowedAction ? "Allowed" : "No"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Security controls" className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: ShieldCheckIcon, label: "HttpOnly signed cookie", detail: "Session token stays out of page scripts" },
          { icon: KeyIcon, label: "Live access checks", detail: "Current privileges are read by the server" },
          { icon: ClockIcon, label: "Fixed 30-second timeout", detail: "Refreshing does not extend the session" },
        ].map(({ icon: Icon, label, detail }) => (
          <div key={label} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.02]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><Icon className="h-4 w-4" /></span>
            <div><p className="text-xs font-bold text-slate-800">{label}</p><p className="mt-1 text-xs leading-relaxed text-slate-600">{detail}</p></div>
          </div>
        ))}
      </section>
    </div>
  );
}
