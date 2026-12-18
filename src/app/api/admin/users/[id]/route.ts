import {
  noStoreJson,
  serializeManagedUserDto,
} from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import {
  normalizeOverridesMap,
  normalizePermissionsMap,
  type PagePermissionsMap,
} from "@/lib/permissions";
import {
  isValidObjectId,
  updateUserPrivilegesSchema,
} from "@/lib/validations/permissions";
import PermissionGroup from "@/models/PermissionGroup";
import Session from "@/models/Session";
import User from "@/models/User";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/admin/users/[id]
 * Updates a user's role, permission groups, and page-level CRUD overrides.
 * Protected against privilege escalation and last-admin lockout.
 */
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiPermission("permissions", "edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid user ID.");
  }

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = updateUserPrivilegesSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid privilege payload."
    );
  }

  const { role, permissionGroupIds } = parsed.data;
  const uniqueGroupIds = [...new Set(permissionGroupIds)];
  const normalizedOverrides = normalizeOverridesMap(
    parsed.data.permissionOverrides
  );

  try {
    await connectToDatabase();

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return jsonError(404, "User account not found.");
    }

    // Only an Admin can assign the Admin role or modify an Admin account's privileges.
    if (
      auth.session.user.role !== "admin" &&
      (role === "admin" || targetUser.role === "admin")
    ) {
      return jsonError(
        403,
        "Only an Admin can modify Admin role assignments."
      );
    }

    // Prevent locking the system out by demoting the final remaining Admin.
    if (targetUser.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return jsonError(
          400,
          "Cannot remove the last remaining Admin account."
        );
      }
    }

    const groupDocs =
      uniqueGroupIds.length > 0
        ? await PermissionGroup.find({ _id: { $in: uniqueGroupIds } }).lean()
        : [];

    if (groupDocs.length !== uniqueGroupIds.length) {
      return jsonError(400, "One or more selected permission groups do not exist.");
    }

    targetUser.role = role;
    targetUser.set("permissionGroupIds", uniqueGroupIds);
    targetUser.permissionOverrides = normalizedOverrides;
    await targetUser.save();

    // Keep any active session documents aligned with the user's new role.
    await Session.updateMany({ userId: targetUser._id }, { $set: { role } });

    const groupMap = new Map<string, PagePermissionsMap>();
    for (const group of groupDocs) {
      groupMap.set(
        group._id.toString(),
        normalizePermissionsMap(group.permissions)
      );
    }

    return noStoreJson({
      message: `Updated privileges for ${targetUser.fullName}.`,
      user: serializeManagedUserDto(targetUser, groupMap),
    });
  } catch (error) {
    return handleApiError(
      "admin-users:patch",
      error,
      "Unable to update user privileges right now."
    );
  }
}
