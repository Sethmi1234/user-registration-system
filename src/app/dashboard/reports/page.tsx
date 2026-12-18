import type { Metadata } from "next";
import { AccessDenied } from "@/components/dashboard/AccessDenied";
import { ReportsWorkspace } from "@/components/dashboard/ReportsWorkspace";
import { requirePageView } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reports",
  description: "Create and manage operational reports.",
};

export default async function ReportsPage() {
  const { session, allowed } = await requirePageView("reports");
  if (!allowed) {
    return <AccessDenied pageLabel="Reports" />;
  }

  return <ReportsWorkspace permissions={session.permissions.reports} />;
}
