import { noStoreJson } from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import {
  isValidObjectId,
  updateManagedUserSchema,
} from "@/lib/validations/permissions";
import Session from "@/models/Session";
import User from "@/models/User";
import { toPublicUser } from "@/types/user";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/users/[id]
 * Updates a user's display name only (requires `users:edit`).
 * Strict schema prevents non-admins from escalating roles or privileges here.
 */
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiPermission("users", "edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid user ID.");
  }

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = updateManagedUserSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid user update payload."
    );
  }

  try {
    await connectToDatabase();

    const target = await User.findById(id);
    if (!target) {
      return jsonError(404, "User not found.");
    }

    if (target.role === "admin" && auth.session.user.role !== "admin") {
      return jsonError(403, "Only an Admin can modify an Admin account.");
    }

    target.fullName = parsed.data.fullName;
    await target.save();

    return noStoreJson({
      message: "User updated.",
      user: {
        ...toPublicUser(target),
        createdAt: target.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(
      "users:patch",
      error,
      "Unable to update user right now."
    );
  }
}

/**
 * DELETE /api/users/[id]
 * Deletes a non-admin account (requires `users:delete`) and revokes its sessions.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiPermission("users", "delete");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid user ID.");
  }

  if (id === auth.session.user.id) {
    return jsonError(400, "You cannot delete your own active account.");
  }

  try {
    await connectToDatabase();

    const target = await User.findById(id).lean();
    if (!target) {
      return jsonError(404, "User not found.");
    }

    if (target.role === "admin") {
      return jsonError(403, "Admin accounts cannot be deleted from Users.");
    }

    await Promise.all([
      User.deleteOne({ _id: id }),
      Session.deleteMany({ userId: id }),
    ]);

    return noStoreJson({ message: "User deleted." });
  } catch (error) {
    return handleApiError(
      "users:delete",
      error,
      "Unable to delete user right now."
    );
  }
}
