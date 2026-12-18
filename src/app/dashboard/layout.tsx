import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import {
  getCurrentSession,
  hasSessionCookie,
  serializeSessionInfo,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const hadCookie = await hasSessionCookie();
  const session = await getCurrentSession();

  if (!session) {
    redirect(hadCookie ? "/login?expired=1" : "/login");
  }

  const info = serializeSessionInfo(session);

  return (
    <DashboardShell
      user={session.user}
      permissions={session.permissions}
      expiresAtIso={info.expiresAt}
      serverNowIso={info.serverNow}
    >
      {children}
    </DashboardShell>
  );
}
