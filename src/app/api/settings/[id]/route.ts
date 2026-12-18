import { noStoreJson } from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import {
  isValidObjectId,
  updateSettingSchema,
} from "@/lib/validations/permissions";
import SystemSetting from "@/models/SystemSetting";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PATCH /api/settings/[id] — Updates a setting (requires `settings:edit`). */
export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiPermission("settings", "edit");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid setting ID.");
  }

  const bodyResult = await parseJsonBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = updateSettingSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return jsonError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid setting update."
    );
  }

  try {
    await connectToDatabase();

    const updated = await SystemSetting.findByIdAndUpdate(
      id,
      {
        $set: {
          ...parsed.data,
          updatedByName: auth.session.user.fullName,
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return jsonError(404, "Setting not found.");
    }

    return noStoreJson({
      message: "Setting updated.",
      setting: {
        id: updated._id.toString(),
        key: updated.key,
        value: updated.value,
        description: updated.description,
        updatedByName: updated.updatedByName,
        updatedAt: new Date(updated.updatedAt).toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(
      "settings:patch",
      error,
      "Unable to update setting right now."
    );
  }
}

/** DELETE /api/settings/[id] — Deletes a setting (requires `settings:delete`). */
export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiPermission("settings", "delete");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return jsonError(400, "Invalid setting ID.");
  }

  try {
    await connectToDatabase();

    const deleted = await SystemSetting.findByIdAndDelete(id).lean();
    if (!deleted) {
      return jsonError(404, "Setting not found.");
    }

    return noStoreJson({ message: "Setting deleted." });
  } catch (error) {
    return handleApiError(
      "settings:delete",
      error,
      "Unable to delete setting right now."
    );
  }
}
