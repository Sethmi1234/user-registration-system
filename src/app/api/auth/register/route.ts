import { NextResponse } from "next/server";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import {
  extractRegisterFieldErrors,
  type RegisterFieldErrors,
  registerSchema,
} from "@/lib/validations/auth";
import User from "@/models/User";
import { toPublicUser } from "@/types/user";

const DUPLICATE_EMAIL_MESSAGE =
  "An account with this email address already exists.";

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function duplicateEmailResponse() {
  return jsonError<RegisterFieldErrors>(409, DUPLICATE_EMAIL_MESSAGE, {
    email: DUPLICATE_EMAIL_MESSAGE,
  });
}

/**
 * POST /api/auth/register
 * Creates a new account. Public registration always receives the
 * least-privileged "user" role — the role is never read from the request.
 */
export async function POST(request: Request) {
  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  const parsed = registerSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError<RegisterFieldErrors>(
      400,
      "Please correct the highlighted fields and try again.",
      extractRegisterFieldErrors(parsed.error)
    );
  }

  const { fullName, email, password } = parsed.data;

  try {
    await connectToDatabase();

    if (await User.exists({ email })) {
      return duplicateEmailResponse();
    }

    const passwordHash = await hashPassword(password);
    // Public registration always creates a least-privileged "staff" account.
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role: "staff",
      permissionGroupIds: [],
      permissionOverrides: {},
    });

    return NextResponse.json(
      {
        message: "Account created successfully. You can now sign in.",
        user: toPublicUser(user),
      },
      { status: 201 }
    );
  } catch (error) {
    // Handles the race where two requests register the same email at once.
    if (isMongoDuplicateKeyError(error)) {
      return duplicateEmailResponse();
    }

    return handleApiError(
      "register",
      error,
      "Unable to complete registration right now. Please try again shortly."
    );
  }
}
