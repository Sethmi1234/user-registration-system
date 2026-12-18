import { isDuplicateKeyError, noStoreJson } from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createManagedUserSchema } from "@/lib/validations/permissions";
import User from "@/models/User";
import { toPublicUser } from "@/types/user";

/** GET /api/users — Lists registered users (requires `users:view`). */
export async function GET() {
  const auth = await requireApiPermission("users", "view");
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const users = await User.find().sort({ createdAt: -1 }).lean();

    return noStoreJson({
      users: users.map((user) => ({
        ...toPublicUser(user),
        createdAt: new Date(user.createdAt).toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError("users:get", error, "Unable to load users right now.");
  }
}

/** POST /api/users — Creates a new staff user (requires `users:create`). */
export async function POST(request: Request) {
  const auth = await requireApiPermission("users", "create");
  if (!auth.ok) return auth.response;

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = createManagedUserSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid user details."
    );
  }

  const { fullName, email, password } = parsed.data;

  try {
    await connectToDatabase();

    if (await User.exists({ email })) {
      return jsonError(409, "An account with this email address already exists.");
    }

    const passwordHash = await hashPassword(password);

    // Users created via the Users page always start as least-privileged "staff".
    const created = await User.create({
      fullName,
      email,
      passwordHash,
      role: "staff",
      permissionGroupIds: [],
      permissionOverrides: {},
    });

    return noStoreJson(
      {
        message: "Staff user created.",
        user: {
          ...toPublicUser(created),
          createdAt: created.createdAt.toISOString(),
        },
      },
      201
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError(409, "An account with this email address already exists.");
    }

    return handleApiError(
      "users:post",
      error,
      "Unable to create user right now."
    );
  }
}
