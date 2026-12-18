import type { Metadata } from "next";
import { AccessDenied } from "@/components/dashboard/AccessDenied";
import { SettingsWorkspace } from "@/components/dashboard/SettingsWorkspace";
import { requirePageView } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage system configuration settings.",
};

export default async function SettingsPage() {
  const { session, allowed } = await requirePageView("settings");
  if (!allowed) {
    return <AccessDenied pageLabel="Settings" />;
  }

  return <SettingsWorkspace permissions={session.permissions.settings} />;
}
