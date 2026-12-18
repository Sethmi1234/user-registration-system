export const USER_ROLES = ["admin", "manager", "staff", "user"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export function isAdminRole(role: UserRole): role is "admin" {
  return role === "admin";
}

export const ASSIGNABLE_ROLES = ["admin", "manager", "staff"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const SYSTEM_PAGES = [
  "dashboard",
  "users",
  "reports",
  "settings",
  "permissions",
] as const;
export type PageKey = (typeof SYSTEM_PAGES)[number];

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete"] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export type PageCrudPermissions = Record<PermissionAction, boolean>;
export type PagePermissionsMap = Record<PageKey, PageCrudPermissions>;

export type PageOverridePermissions = Partial<Record<PermissionAction, boolean>>;
export type PermissionOverridesMap = Partial<
  Record<PageKey, PageOverridePermissions>
>;

export interface PageDefinition {
  key: PageKey;
  label: string;
  href: string;
  description: string;
}

export const PAGE_DEFINITIONS: readonly PageDefinition[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    description: "Session overview, active privileges, and quick navigation.",
  },
  {
    key: "users",
    label: "Users",
    href: "/dashboard/users",
    description: "View, create, edit, and remove staff user accounts.",
  },
  {
    key: "reports",
    label: "Reports",
    href: "/dashboard/reports",
    description: "Manage operational reports and publishing statuses.",
  },
  {
    key: "settings",
    label: "Settings",
    href: "/dashboard/settings",
    description: "Configure system-wide application parameters.",
  },
  {
    key: "permissions",
    label: "Permissions",
    href: "/dashboard/permissions",
    description: "Manage user roles, permission groups, and page CRUD access.",
  },
] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Manager",
  staff: "Staff",
  user: "Staff",
};

export function createEmptyCrud(): PageCrudPermissions {
  return { view: false, create: false, edit: false, delete: false };
}

export function createFullCrud(): PageCrudPermissions {
  return { view: true, create: true, edit: true, delete: true };
}

export function createEmptyPermissions(): PagePermissionsMap {
  return {
    dashboard: createEmptyCrud(),
    users: createEmptyCrud(),
    reports: createEmptyCrud(),
    settings: createEmptyCrud(),
    permissions: createEmptyCrud(),
  };
}

export function createFullPermissions(): PagePermissionsMap {
  return {
    dashboard: createFullCrud(),
    users: createFullCrud(),
    reports: createFullCrud(),
    settings: createFullCrud(),
    permissions: createFullCrud(),
  };
}

export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, PagePermissionsMap> = {
  admin: createFullPermissions(),
  manager: {
    dashboard: { view: true, create: false, edit: false, delete: false },
    users: { view: true, create: false, edit: true, delete: false },
    reports: { view: true, create: true, edit: true, delete: false },
    settings: { view: true, create: false, edit: false, delete: false },
    permissions: createEmptyCrud(),
  },
  staff: {
    dashboard: { view: true, create: false, edit: false, delete: false },
    users: createEmptyCrud(),
    reports: createEmptyCrud(),
    settings: createEmptyCrud(),
    permissions: createEmptyCrud(),
  },
  // Legacy "user" role maps to the same least-privileged baseline as "staff".
  user: {
    dashboard: { view: true, create: false, edit: false, delete: false },
    users: createEmptyCrud(),
    reports: createEmptyCrud(),
    settings: createEmptyCrud(),
    permissions: createEmptyCrud(),
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Normalizes any raw permission map into a strict, consistent PagePermissionsMap. */
export function normalizePermissionsMap(raw: unknown): PagePermissionsMap {
  const result = createEmptyPermissions();
  if (!isRecord(raw)) {
    return result;
  }

  for (const page of SYSTEM_PAGES) {
    const pageRaw = raw[page];
    if (!isRecord(pageRaw)) continue;

    // Permission data is security-sensitive: only an explicit boolean `true`
    // grants access. Malformed legacy values must fail closed.
    const view = pageRaw.view === true;
    result[page] = {
      view,
      create: view && pageRaw.create === true,
      edit: view && pageRaw.edit === true,
      delete: view && pageRaw.delete === true,
    };
  }

  return result;
}

/** Normalizes raw per-user permission overrides, keeping only explicit booleans. */
export function normalizeOverridesMap(raw: unknown): PermissionOverridesMap {
  const result: PermissionOverridesMap = {};
  if (!isRecord(raw)) {
    return result;
  }

  for (const page of SYSTEM_PAGES) {
    const pageRaw = raw[page];
    if (!isRecord(pageRaw)) continue;

    const pageOverride: PageOverridePermissions = {};
    for (const action of PERMISSION_ACTIONS) {
      if (typeof pageRaw[action] === "boolean") {
        pageOverride[action] = pageRaw[action];
      }
    }

    if (Object.keys(pageOverride).length > 0) {
      result[page] = pageOverride;
    }
  }

  return result;
}

/**
 * Resolves effective page-level CRUD permissions for a user:
 * 1. Start from role baseline (`ROLE_DEFAULT_PERMISSIONS[role]`).
 * 2. Union (`||`) all assigned Permission Groups.
 * 3. Apply explicit individual user overrides (`true` grants, `false` revokes).
 * 4. Enforce page-level integrity: if `view` is false, `create/edit/delete` are false.
 * 5. Guarantee `admin` always keeps `dashboard:view` and `permissions` full CRUD
 *    to prevent accidental admin lockout.
 */
export function resolveEffectivePermissions(
  role: UserRole,
  groupPermissionsList: readonly PagePermissionsMap[] = [],
  overrides: PermissionOverridesMap = {}
): PagePermissionsMap {
  const roleDefaults = ROLE_DEFAULT_PERMISSIONS[role] ?? ROLE_DEFAULT_PERMISSIONS.staff;
  const effective = createEmptyPermissions();

  for (const page of SYSTEM_PAGES) {
    for (const action of PERMISSION_ACTIONS) {
      let allowed = Boolean(roleDefaults[page]?.[action]);

      for (const groupMap of groupPermissionsList) {
        if (groupMap[page]?.[action]) {
          allowed = true;
          break;
        }
      }

      const overrideValue = overrides[page]?.[action];
      if (typeof overrideValue === "boolean") {
        allowed = overrideValue;
      }

      effective[page][action] = allowed;
    }

    // Cannot create/edit/delete on a page without view access.
    if (!effective[page].view) {
      effective[page].create = false;
      effective[page].edit = false;
      effective[page].delete = false;
    }
  }

  if (role === "admin") {
    effective.dashboard.view = true;
    effective.permissions = createFullCrud();
  } else {
    // Permission administration is reserved to Admin accounts, even if a
    // group or stale override contains grants for this page.
    effective.permissions = createEmptyCrud();
  }

  return effective;
}

/** Checks whether a specific page CRUD action is permitted. */
export function hasPermission(
  permissions: PagePermissionsMap,
  page: PageKey,
  action: PermissionAction
): boolean {
  return Boolean(permissions[page]?.[action]);
}

/** Returns only the page definitions the user is allowed to view. */
export function getAccessiblePages(
  permissions: PagePermissionsMap
): readonly PageDefinition[] {
  return PAGE_DEFINITIONS.filter((page) => permissions[page.key]?.view);
}

/** Normalizes legacy `"user"` role to `"staff"` for UI selectors. */
export function toAssignableRole(role: UserRole): AssignableRole {
  return role === "user" ? "staff" : role;
}
