import { NextResponse } from "next/server";
import {
  normalizeOverridesMap,
  normalizePermissionsMap,
  type PagePermissionsMap,
  resolveEffectivePermissions,
  type UserRole,
} from "@/lib/permissions";
import type { ManagedUserDto, PermissionGroupDto } from "@/types/user";

export function noStoreJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

interface RawGroupRecord {
  _id: { toString(): string };
  name: string;
  description?: string;
  permissions: unknown;
  createdAt: Date;
  updatedAt: Date;
}

interface RawUserRecord {
  _id: { toString(): string };
  fullName: string;
  email: string;
  role: UserRole;
  permissionGroupIds?: Array<{ toString(): string }>;
  permissionOverrides?: unknown;
  createdAt: Date;
}

export function serializeGroupDto(
  group: RawGroupRecord,
  memberCount = 0
): PermissionGroupDto {
  return {
    id: group._id.toString(),
    name: group.name,
    description: group.description ?? "",
    permissions: normalizePermissionsMap(group.permissions),
    memberCount,
    createdAt: new Date(group.createdAt).toISOString(),
    updatedAt: new Date(group.updatedAt).toISOString(),
  };
}

export function serializeManagedUserDto(
  user: RawUserRecord,
  groupMap: ReadonlyMap<string, PagePermissionsMap>
): ManagedUserDto {
  const permissionGroupIds = Array.isArray(user.permissionGroupIds)
    ? user.permissionGroupIds.map((id) => id.toString())
    : [];

  const assignedGroupPermissions = permissionGroupIds
    .map((id) => groupMap.get(id))
    .filter((item): item is PagePermissionsMap => Boolean(item));

  const permissionOverrides = normalizeOverridesMap(user.permissionOverrides);
  const effectivePermissions = resolveEffectivePermissions(
    user.role,
    assignedGroupPermissions,
    permissionOverrides
  );

  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    createdAt: new Date(user.createdAt).toISOString(),
    permissionGroupIds,
    permissionOverrides,
    effectivePermissions,
  };
}
