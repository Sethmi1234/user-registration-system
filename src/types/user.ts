import type {
  PagePermissionsMap,
  PermissionOverridesMap,
  UserRole,
} from "@/lib/permissions";

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface ManagedUserDto extends PublicUser {
  createdAt: string;
  permissionGroupIds: string[];
  permissionOverrides: PermissionOverridesMap;
  effectivePermissions: PagePermissionsMap;
}

export interface PermissionGroupDto {
  id: string;
  name: string;
  description: string;
  permissions: PagePermissionsMap;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

interface SerializableUser {
  _id: { toString(): string };
  fullName: string;
  email: string;
  role: UserRole;
}

/** Maps a Mongoose user document or lean record to a safe public DTO. */
export function toPublicUser(user: SerializableUser): PublicUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  };
}
