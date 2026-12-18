import { NextResponse } from "next/server";
import { handleApiError, jsonError } from "@/lib/api-response";
import {
  clearSessionCookie,
  getCurrentSession,
  hasSessionCookie,
  serializeSessionInfo,
} from "@/lib/session";

/**
 * GET /api/auth/session
 * Verifies the active session strictly on the server and returns remaining time.
 */
export async function GET() {
  try {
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

      return response;
    }

    return NextResponse.json(
      {
        authenticated: true,
        user: session.user,
        permissions: session.permissions,
        session: serializeSessionInfo(session),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    return handleApiError(
      "session",
      error,
      "Unable to verify session right now. Please try again shortly."
    );
  }
}
