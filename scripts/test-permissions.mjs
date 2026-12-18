import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Allow Node's native TypeScript runner to resolve extensionless relative
// imports (like `../permissions` inside `src/lib/validations/permissions.ts`).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !/\.[a-z]+$/i.test(specifier)
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const permissionsMod = await import(
  new URL("../src/lib/permissions.ts", import.meta.url).href
);
const validationMod = await import(
  new URL("../src/lib/validations/permissions.ts", import.meta.url).href
);

const {
  createEmptyPermissions,
  getAccessiblePages,
  hasPermission,
  normalizeOverridesMap,
  normalizePermissionsMap,
  resolveEffectivePermissions,
  ROLE_DEFAULT_PERMISSIONS,
} = permissionsMod;

const {
  createManagedUserSchema,
  permissionGroupSchema,
  updateManagedUserSchema,
  updateUserPrivilegesSchema,
} = validationMod;

// Silence unused import warning for fileURLToPath check if not needed
void fileURLToPath;

test("Admin role grants full CRUD permissions across all pages", () => {
  const effective = resolveEffectivePermissions("admin", [], {});
  for (const page of ["dashboard", "users", "reports", "settings", "permissions"]) {
    for (const action of ["view", "create", "edit", "delete"]) {
      assert.equal(hasPermission(effective, page, action), true);
    }
  }
  assert.equal(getAccessiblePages(effective).length, 5);
});

test("Manager role grants scoped access and denies Permissions management", () => {
  const effective = resolveEffectivePermissions("manager", [], {});
  assert.equal(hasPermission(effective, "dashboard", "view"), true);
  assert.equal(hasPermission(effective, "users", "view"), true);
  assert.equal(hasPermission(effective, "users", "edit"), true);
  assert.equal(hasPermission(effective, "users", "delete"), false);
  assert.equal(hasPermission(effective, "reports", "create"), true);
  assert.equal(hasPermission(effective, "reports", "delete"), false);
  assert.equal(hasPermission(effective, "permissions", "view"), false);

  const visibleKeys = getAccessiblePages(effective).map((p) => p.key);
  assert.deepEqual(visibleKeys, ["dashboard", "users", "reports", "settings"]);
});

test("Staff and legacy user roles only see Dashboard by default", () => {
  for (const role of ["staff", "user"]) {
    const effective = resolveEffectivePermissions(role, [], {});
    assert.equal(hasPermission(effective, "dashboard", "view"), true);
    assert.equal(hasPermission(effective, "users", "view"), false);
    assert.equal(hasPermission(effective, "reports", "view"), false);
    assert.equal(hasPermission(effective, "settings", "view"), false);
    assert.equal(hasPermission(effective, "permissions", "view"), false);
    assert.deepEqual(
      getAccessiblePages(effective).map((p) => p.key),
      ["dashboard"]
    );
  }
});

test("Permission Groups union cleanly onto a Staff user", () => {
  const reportsGroup = createEmptyPermissions();
  reportsGroup.reports = { view: true, create: true, edit: false, delete: false };

  const settingsGroup = createEmptyPermissions();
  settingsGroup.settings = { view: true, create: false, edit: true, delete: false };

  const effective = resolveEffectivePermissions(
    "staff",
    [reportsGroup, settingsGroup],
    {}
  );

  assert.equal(hasPermission(effective, "reports", "view"), true);
  assert.equal(hasPermission(effective, "reports", "create"), true);
  assert.equal(hasPermission(effective, "reports", "edit"), false);
  assert.equal(hasPermission(effective, "settings", "view"), true);
  assert.equal(hasPermission(effective, "settings", "edit"), true);
  assert.equal(hasPermission(effective, "users", "view"), false);
  assert.deepEqual(
    getAccessiblePages(effective).map((p) => p.key),
    ["dashboard", "reports", "settings"]
  );
});

test("Only Admin can access privilege management, even if a group or override grants it", () => {
  const attemptedGrant = createEmptyPermissions();
  attemptedGrant.permissions = {
    view: true,
    create: true,
    edit: true,
    delete: true,
  };

  const effective = resolveEffectivePermissions("staff", [attemptedGrant], {
    permissions: { view: true, create: true, edit: true, delete: true },
  });

  assert.deepEqual(effective.permissions, {
    view: false,
    create: false,
    edit: false,
    delete: false,
  });
  assert.deepEqual(resolveEffectivePermissions("admin", [], {}).permissions, {
    view: true,
    create: true,
    edit: true,
    delete: true,
  });
});

test("Individual overrides can grant specific actions and revoke role/group grants", () => {
  const reportsGroup = createEmptyPermissions();
  reportsGroup.reports = { view: true, create: true, edit: true, delete: false };

  const overrides = normalizeOverridesMap({
    users: { view: true, create: true },
    reports: { edit: false },
  });

  const effective = resolveEffectivePermissions(
    "staff",
    [reportsGroup],
    overrides
  );

  // Granted individually
  assert.equal(hasPermission(effective, "users", "view"), true);
  assert.equal(hasPermission(effective, "users", "create"), true);
  assert.equal(hasPermission(effective, "users", "delete"), false);

  // Revoked individually even though group granted it
  assert.equal(hasPermission(effective, "reports", "view"), true);
  assert.equal(hasPermission(effective, "reports", "create"), true);
  assert.equal(hasPermission(effective, "reports", "edit"), false);
});

test("Revoking `view` on a page automatically disables create, edit, and delete", () => {
  const overrides = normalizeOverridesMap({
    reports: { view: false },
  });

  const effective = resolveEffectivePermissions("manager", [], overrides);
  assert.equal(effective.reports.view, false);
  assert.equal(effective.reports.create, false);
  assert.equal(effective.reports.edit, false);
  assert.equal(effective.reports.delete, false);
  assert.equal(
    getAccessiblePages(effective).some((p) => p.key === "reports"),
    false
  );
});

test("Admin retains permissions CRUD and dashboard view to prevent self-lockout", () => {
  const overrides = normalizeOverridesMap({
    dashboard: { view: false },
    permissions: { view: false, edit: false, delete: false },
  });

  const effective = resolveEffectivePermissions("admin", [], overrides);
  assert.equal(effective.dashboard.view, true);
  assert.deepEqual(effective.permissions, {
    view: true,
    create: true,
    edit: true,
    delete: true,
  });
});

test("normalizePermissionsMap drops create/edit/delete when view is false", () => {
  const normalized = normalizePermissionsMap({
    reports: { view: false, create: true, edit: true, delete: true },
  });
  assert.deepEqual(normalized.reports, {
    view: false,
    create: false,
    edit: false,
    delete: false,
  });
});

test("normalizePermissionsMap fails closed on malformed non-boolean values", () => {
  const normalized = normalizePermissionsMap({
    reports: { view: "true", create: 1, edit: true, delete: true },
  });
  assert.deepEqual(normalized.reports, {
    view: false,
    create: false,
    edit: false,
    delete: false,
  });
});

test("Validation schemas block privilege escalation via managed user updates", () => {
  const escalated = updateManagedUserSchema.safeParse({
    fullName: "Normal Name",
    role: "admin",
  });
  assert.equal(escalated.success, false);

  const validUpdate = updateManagedUserSchema.safeParse({
    fullName: "Jane   Doe",
  });
  assert.equal(validUpdate.success, true);
  if (validUpdate.success) {
    assert.equal(validUpdate.data.fullName, "Jane Doe");
  }

  const badGroupId = updateUserPrivilegesSchema.safeParse({
    role: "manager",
    permissionGroupIds: ["not-an-object-id"],
  });
  assert.equal(badGroupId.success, false);

  const validGroup = permissionGroupSchema.safeParse({
    name: "  QA   Team ",
    description: "Read-only reports",
    permissions: ROLE_DEFAULT_PERMISSIONS.staff,
  });
  assert.equal(validGroup.success, true);
  if (validGroup.success) {
    assert.equal(validGroup.data.name, "QA Team");
  }

  const validStaffCreate = createManagedUserSchema.safeParse({
    fullName: "Staff One",
    email: "STAFF@Example.com",
    password: "Password1!",
  });
  assert.equal(validStaffCreate.success, true);
  if (validStaffCreate.success) {
    assert.equal(validStaffCreate.data.email, "staff@example.com");
  }
});
