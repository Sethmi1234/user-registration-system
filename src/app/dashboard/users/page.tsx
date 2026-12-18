import type { Metadata } from "next";
import { AccessDenied } from "@/components/dashboard/AccessDenied";
import { UsersWorkspace } from "@/components/dashboard/UsersWorkspace";
import { requirePageView } from "@/lib/authorization";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Users",
  description: "Manage staff user accounts with page-level permissions.",
};

export default async function UsersPage() {
  const { session, allowed } = await requirePageView("users");
  if (!allowed) {
    return <AccessDenied pageLabel="Users" />;
  }

  return (
    <UsersWorkspace
      permissions={session.permissions.users}
      currentUserId={session.user.id}
    />
  );
}
