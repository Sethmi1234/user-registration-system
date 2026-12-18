import {
  isDuplicateKeyError,
  noStoreJson,
  serializeGroupDto,
} from "@/lib/admin-serializers";
import { handleApiError, jsonError, parseJsonBody } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import { normalizePermissionsMap } from "@/lib/permissions";
import { permissionGroupSchema } from "@/lib/validations/permissions";
import PermissionGroup from "@/models/PermissionGroup";
import User from "@/models/User";

/** GET /api/admin/groups — Lists all permission groups with member counts. */
export async function GET() {
  const auth = await requireApiPermission("permissions", "view");
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();

    const [groups, users] = await Promise.all([
      PermissionGroup.find().sort({ name: 1 }).lean(),
      User.find({}, { permissionGroupIds: 1 }).lean(),
    ]);

    const counts = new Map<string, number>();
    for (const user of users) {
      if (Array.isArray(user.permissionGroupIds)) {
        for (const gid of user.permissionGroupIds) {
          const key = gid.toString();
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
    }

    return noStoreJson({
      groups: groups.map((group) =>
        serializeGroupDto(group, counts.get(group._id.toString()) ?? 0)
      ),
    });
  } catch (error) {
    return handleApiError(
      "admin-groups:get",
      error,
      "Unable to load permission groups right now."
    );
  }
}

/** POST /api/admin/groups — Creates a new reusable permission group. */
export async function POST(request: Request) {
  const auth = await requireApiPermission("permissions", "create");
  if (!auth.ok) return auth.response;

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

    const duplicate = await PermissionGroup.exists({ name });
    if (duplicate) {
      return jsonError(409, "A permission group with this name already exists.");
    }

    const created = await PermissionGroup.create({
      name,
      description,
      permissions: normalizePermissionsMap(permissions),
    });

    return noStoreJson(
      {
        message: "Permission group created.",
        group: serializeGroupDto(created, 0),
      },
      201
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError(409, "A permission group with this name already exists.");
    }

    return handleApiError(
      "admin-groups:post",
      error,
      "Unable to create permission group right now."
    );
  }
}
