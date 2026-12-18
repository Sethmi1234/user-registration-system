import type { Metadata } from "next";
import { AccessDenied } from "@/components/dashboard/AccessDenied";
import { PermissionsAdminPanel } from "@/components/dashboard/PermissionsAdminPanel";
import { requirePageView } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Permissions",
  description: "Administer user roles, permission groups, and page CRUD rules.",
};

export default async function PermissionsPage() {
  const { session, allowed } = await requirePageView("permissions");
  if (!allowed) {
    return <AccessDenied pageLabel="Permissions" />;
  }

  return (
    <PermissionsAdminPanel
      permissions={session.permissions.permissions}
      currentUserRole={session.user.role}
    />
  );
}
