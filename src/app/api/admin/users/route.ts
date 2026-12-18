import {
  noStoreJson,
  serializeGroupDto,
  serializeManagedUserDto,
} from "@/lib/admin-serializers";
import { handleApiError } from "@/lib/api-response";
import { requireApiPermission } from "@/lib/authorization";
import { connectToDatabase } from "@/lib/db";
import { normalizePermissionsMap, type PagePermissionsMap } from "@/lib/permissions";
import PermissionGroup from "@/models/PermissionGroup";
import User from "@/models/User";

/** GET /api/admin/users — Lists all users with their effective permissions & groups. */
export async function GET() {
  const auth = await requireApiPermission("permissions", "view");
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();

    const [users, groups] = await Promise.all([
      User.find().sort({ createdAt: -1 }).lean(),
      PermissionGroup.find().sort({ name: 1 }).lean(),
    ]);

    const groupPermissionsMap = new Map<string, PagePermissionsMap>();
    const memberCounts = new Map<string, number>();

    for (const group of groups) {
      const id = group._id.toString();
      groupPermissionsMap.set(id, normalizePermissionsMap(group.permissions));
      memberCounts.set(id, 0);
    }

    const userDtos = users.map((user) => {
      if (Array.isArray(user.permissionGroupIds)) {
        for (const gid of user.permissionGroupIds) {
          const key = gid.toString();
          memberCounts.set(key, (memberCounts.get(key) ?? 0) + 1);
        }
      }
      return serializeManagedUserDto(user, groupPermissionsMap);
    });

    const groupDtos = groups.map((group) =>
      serializeGroupDto(group, memberCounts.get(group._id.toString()) ?? 0)
    );

    return noStoreJson({ users: userDtos, groups: groupDtos });
  } catch (error) {
    return handleApiError(
      "admin-users:get",
      error,
      "Unable to load user privileges right now."
    );
  }
}
