import { NextResponse } from "next/server";
import { clearSessionCookie, revokeCurrentSession } from "@/lib/session";

/**
 * POST /api/auth/logout
 * Immediately invalidates the server-side session record and clears the cookie.
 */
export async function POST() {
  await revokeCurrentSession();

  const response = NextResponse.json(
    { message: "Signed out successfully." },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );

  clearSessionCookie(response);
  return response;
}
