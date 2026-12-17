import { NextResponse } from "next/server";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { verifyPasswordSafe } from "@/lib/password";
import {
  attachSessionCookie,
  createSession,
  revokeCurrentSession,
  SESSION_DURATION_SECONDS,
} from "@/lib/session";
import {
  extractLoginFieldErrors,
  type LoginFieldErrors,
  loginSchema,
} from "@/lib/validations/auth";
import User from "@/models/User";
import { toPublicUser } from "@/types/user";

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";

/**
 * POST /api/auth/login
 * Authenticates credentials against the stored bcrypt hash and starts a fixed
 * 30-second server-enforced session backed by an HTTP-only signed cookie.
 */
export async function POST(request: Request) {
  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  const parsed = loginSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError<LoginFieldErrors>(
      400,
      "Please correct the highlighted fields and try again.",
      extractLoginFieldErrors(parsed.error)
    );
  }

  const { email, password } = parsed.data;

  try {
    await connectToDatabase();

    // passwordHash has `select: false` on the schema, so request it explicitly.
    const user = await User.findOne({ email }).select("+passwordHash").lean();
    const isMatch = await verifyPasswordSafe(password, user?.passwordHash);

    if (!user || !isMatch) {
      return jsonError(401, INVALID_CREDENTIALS_MESSAGE);
    }

    await revokeCurrentSession();

    const publicUser = toPublicUser(user);
    const session = await createSession(publicUser);

    const response = NextResponse.json(
      {
        message: "Signed in successfully.",
        user: publicUser,
        session: {
          id: session.sessionId,
          createdAt: session.createdAt.toISOString(),
          expiresAt: session.expiresAt.toISOString(),
          durationSeconds: SESSION_DURATION_SECONDS,
        },
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );

    attachSessionCookie(response, session.token, session.expiresAt);
    return response;
  } catch (error) {
    return handleApiError(
      "login",
      error,
      "Unable to sign in right now. Please try again shortly."
    );
  }
}
