import {
  isDuplicateKeyError,
  noStoreJson,
  serializeGroupDto,
} from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import { normalizePermissionsMap } from "@/lib/permissions";
import {
  isValidObjectId,
  permissionGroupSchema,
} from "@/lib/validations/permissions";
import PermissionGroup from "@/models/PermissionGroup";
import User from "@/models/User";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PATCH /api/admin/groups/[id] — Updates a permission group's details & CRUD matrix. */
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiPermission("permissions", "edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid permission group ID.");
  }

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = permissionGroupSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid permission group details."
    );
  }

  const { name, description, permissions } = parsed.data;

  try {
    await connectToDatabase();

    const duplicate = await PermissionGroup.exists({
      name,
      _id: { $ne: id },
    });
    if (duplicate) {
      return jsonError(409, "Another permission group already uses this name.");
    }

    const updated = await PermissionGroup.findByIdAndUpdate(
      id,
      {
        $set: {
          name,
          description,
          permissions: normalizePermissionsMap(permissions),
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return jsonError(404, "Permission group not found.");
    }

    const memberCount = await User.countDocuments({ permissionGroupIds: id });

    return noStoreJson({
      message: "Permission group updated.",
      group: serializeGroupDto(updated, memberCount),
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError(409, "Another permission group already uses this name.");
    }

    return handleApiError(
      "admin-groups:patch",
      error,
      "Unable to update permission group right now."
    );
  }
}

/** DELETE /api/admin/groups/[id] — Deletes a group and unassigns it from all users. */
export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiPermission("permissions", "delete");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid permission group ID.");
  }

  try {
    await connectToDatabase();

    const deleted = await PermissionGroup.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError(404, "Permission group not found.");
    }

    await User.updateMany(
      { permissionGroupIds: id },
      { $pull: { permissionGroupIds: id } }
    );

    return noStoreJson({ message: "Permission group deleted." });
  } catch (error) {
    return handleApiError(
      "admin-groups:delete",
      error,
      "Unable to delete permission group right now."
    );
  }
}
