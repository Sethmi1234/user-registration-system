import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import { jsonError } from "@/lib/api-response";
import {
  hasPermission,
  isAdminRole,
  type PageKey,
  type PermissionAction,
} from "@/lib/permissions";
import {
  type ActiveSession,
  clearSessionCookie,
  getCurrentSession,
  hasSessionCookie,
} from "@/lib/session";

export type ApiAuthResult =
  | { ok: true; session: ActiveSession }
  | { ok: false; response: NextResponse };

/** Ensures the API request carries a valid, non-expired server session. */
export async function requireApiAuth(): Promise<ApiAuthResult> {
  const hadCookie = await hasSessionCookie();
  const session = await getCurrentSession();

  if (!session) {
    const response = jsonError(
      401,
      hadCookie
        ? "Your session has expired. Please sign in again."
        : "Authentication required."
    );
    response.headers.set("Cache-Control", "no-store");

    if (hadCookie) {
      clearSessionCookie(response);
    }

    return { ok: false, response };
  }

  return { ok: true, session };
}

/**
 * Enforces both authentication (401) and page-level CRUD authorization (403)
 * on backend API routes.
 */
export async function requireApiPermission(
  page: PageKey,
  action: PermissionAction
): Promise<ApiAuthResult> {
  const authResult = await requireApiAuth();
  if (!authResult.ok) {
    return authResult;
  }

  if (!hasPermission(authResult.session.permissions, page, action)) {
    const response = jsonError(
      403,
      `Access denied. You do not have permission to ${action} ${page}.`
    );
    response.headers.set("Cache-Control", "no-store");
    return { ok: false, response };
  }

  return authResult;
}

/** Permission administration APIs are restricted to the Admin role. */
export async function requireAdminApiPermission(
  action: PermissionAction
): Promise<ApiAuthResult> {
  const authResult = await requireApiPermission("permissions", action);
  if (!authResult.ok) {
    return authResult;
  }

  if (!isAdminRole(authResult.session.user.role)) {
    const response = jsonError(
      403,
      "Access denied. Only an Admin can manage user privileges."
    );
    response.headers.set("Cache-Control", "no-store");
    return { ok: false, response };
  }

  return authResult;
}

/**
 * Server Component page guard: redirects unauthenticated/expired visitors to
 * login and reports whether the active user holds `view` permission for `page`.
 */
export async function requirePageView(page: PageKey): Promise<{
  session: ActiveSession;
  allowed: boolean;
}> {
  const hadCookie = await hasSessionCookie();
  const session = await getCurrentSession();

  if (!session) {
    redirect(hadCookie ? "/login?expired=1" : "/login");
  }

  return {
    session,
    allowed:
      (page !== "permissions" || isAdminRole(session.user.role)) &&
      hasPermission(session.permissions, page, "view"),
  };
}
