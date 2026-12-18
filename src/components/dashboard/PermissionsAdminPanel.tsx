"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import {
  CheckIcon,
  EditIcon,
  KeyIcon,
  PlusIcon,
  SpinnerIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/ui/icons";
import {
  ASSIGNABLE_ROLES,
  type AssignableRole,
  createEmptyPermissions,
  normalizeOverridesMap,
  PAGE_DEFINITIONS,
  type PageCrudPermissions,
  type PageKey,
  type PagePermissionsMap,
  PERMISSION_ACTIONS,
  type PermissionAction,
  type PermissionOverridesMap,
  resolveEffectivePermissions,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
  toAssignableRole,
  type UserRole,
} from "@/lib/permissions";
import { workspaceFetch } from "@/lib/workspace-fetch";
import type { ManagedUserDto, PermissionGroupDto } from "@/types/user";

interface PermissionsAdminPanelProps {
  permissions: PageCrudPermissions;
  currentUserRole: UserRole;
}

type AdminTab = "users" | "groups";

type PermissionSource = "role" | "group" | "granted" | "revoked" | "none";

const SOURCE_BADGES: Record<
  PermissionSource,
  { label: string; classes: string } | null
> = {
  role: { label: "Role", classes: "bg-slate-100 text-slate-600" },
  group: { label: "Group", classes: "bg-sky-50 text-sky-700" },
  granted: { label: "Granted", classes: "bg-emerald-50 text-emerald-700" },
  revoked: { label: "Revoked", classes: "bg-red-50 text-red-600" },
  none: null,
};

function getCellSource(
  role: UserRole,
  groupPermissions: readonly PagePermissionsMap[],
  overrides: PermissionOverridesMap,
  page: PageKey,
  action: PermissionAction
): PermissionSource {
  const override = overrides[page]?.[action];
  if (override === true) return "granted";
  if (override === false) return "revoked";
  if (ROLE_DEFAULT_PERMISSIONS[role]?.[page]?.[action]) return "role";
  if (groupPermissions.some((g) => g[page]?.[action])) return "group";
  return "none";
}

function summarizeGroupPermissions(permissions: PagePermissionsMap): string[] {
  const summary: string[] = [];
  for (const page of PAGE_DEFINITIONS) {
    const actions = PERMISSION_ACTIONS.filter((a) => permissions[page.key][a]);
    if (actions.length > 0) {
      summary.push(`${page.label}: ${actions.join("/")}`);
    }
  }
  return summary;
}

export function PermissionsAdminPanel({
  permissions,
  currentUserRole,
}: PermissionsAdminPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [users, setUsers] = useState<ManagedUserDto[]>([]);
  const [groups, setGroups] = useState<PermissionGroupDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // User privileges editor state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [draftRole, setDraftRole] = useState<AssignableRole>("staff");
  const [draftGroupIds, setDraftGroupIds] = useState<string[]>([]);
  const [draftOverrides, setDraftOverrides] =
    useState<PermissionOverridesMap>({});
  const [isSavingUser, setIsSavingUser] = useState(false);

  // Group editor state
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupPermissions, setGroupPermissions] = useState<PagePermissionsMap>(
    createEmptyPermissions()
  );
  const [isSavingGroup, setIsSavingGroup] = useState(false);
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?expired=1");
    router.refresh();
  }, [router]);

  const applySelectedUser = useCallback((user: ManagedUserDto) => {
    setSelectedUserId(user.id);
    setDraftRole(toAssignableRole(user.role));
    setDraftGroupIds(user.permissionGroupIds);
    setDraftOverrides(user.permissionOverrides);
  }, []);

  const refreshData = useCallback(
    async (preferredUserId?: string | null) => {
      const res = await workspaceFetch<{
        users: ManagedUserDto[];
        groups: PermissionGroupDto[];
      }>("/api/admin/users", { method: "GET" }, handleUnauthorized);

      if (res.ok && res.data) {
        setUsers(res.data.users);
        setGroups(res.data.groups);
        const nextUser =
          (preferredUserId
            ? res.data.users.find((u) => u.id === preferredUserId)
            : null) ?? res.data.users[0];
        if (nextUser) {
          applySelectedUser(nextUser);
        }
      } else if (res.error) {
        setError(res.error);
      }
      setIsLoading(false);
    },
    [handleUnauthorized, applySelectedUser]
  );

  useEffect(() => {
    let cancelled = false;
    workspaceFetch<{
      users: ManagedUserDto[];
      groups: PermissionGroupDto[];
    }>("/api/admin/users", { method: "GET" }, handleUnauthorized).then(
      (res) => {
        if (cancelled) return;
        if (res.ok && res.data) {
          setUsers(res.data.users);
          setGroups(res.data.groups);
          if (res.data.users.length > 0) {
            applySelectedUser(res.data.users[0]);
          }
        } else if (res.error) {
          setError(res.error);
        }
        setIsLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [handleUnauthorized, applySelectedUser]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId]
  );

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return users;
    return users.filter(
      (user) =>
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        ROLE_LABELS[user.role].toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  const selectedGroupPermissions = useMemo(
    () =>
      groups
        .filter((g) => draftGroupIds.includes(g.id))
        .map((g) => g.permissions),
    [groups, draftGroupIds]
  );

  const liveEffective = useMemo(
    () =>
      resolveEffectivePermissions(
        draftRole,
        selectedGroupPermissions,
        draftOverrides
      ),
    [draftRole, selectedGroupPermissions, draftOverrides]
  );

  const canModifySelectedUser =
    currentUserRole === "admin" &&
    permissions.edit &&
    selectedUser !== null;

  function toggleUserGroup(groupId: string) {
    setDraftGroupIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId]
    );
  }

  function toggleUserAction(page: PageKey, action: PermissionAction) {
    const baseValue =
      Boolean(ROLE_DEFAULT_PERMISSIONS[draftRole]?.[page]?.[action]) ||
      selectedGroupPermissions.some((g) => g[page]?.[action]);
    const currentEffective = liveEffective[page][action];
    const nextEffective = !currentEffective;

    const nextOverrides: PermissionOverridesMap = normalizeOverridesMap(
      draftOverrides
    );

    const setPageOverride = (targetAction: PermissionAction, targetVal: boolean) => {
      const targetBase =
        Boolean(ROLE_DEFAULT_PERMISSIONS[draftRole]?.[page]?.[targetAction]) ||
        selectedGroupPermissions.some((g) => g[page]?.[targetAction]);

      const pageEntry = { ...(nextOverrides[page] ?? {}) };
      if (targetVal === targetBase) {
        delete pageEntry[targetAction];
      } else {
        pageEntry[targetAction] = targetVal;
      }

      if (Object.keys(pageEntry).length === 0) {
        delete nextOverrides[page];
      } else {
        nextOverrides[page] = pageEntry;
      }
    };

    if (nextEffective === baseValue) {
      setPageOverride(action, nextEffective);
    } else {
      setPageOverride(action, nextEffective);
    }

    // Keep page-level consistency: enabling create/edit/delete enables view;
    // disabling view disables create/edit/delete.
    if (action !== "view" && nextEffective) {
      setPageOverride("view", true);
    } else if (action === "view" && !nextEffective) {
      setPageOverride("create", false);
      setPageOverride("edit", false);
      setPageOverride("delete", false);
    }

    setDraftOverrides(nextOverrides);
  }

  async function handleSaveUserPrivileges() {
    if (!selectedUser) return;
    setError(null);
    setSuccess(null);
    setIsSavingUser(true);

    const res = await workspaceFetch<{
      message?: string;
      user: ManagedUserDto;
    }>(
      `/api/admin/users/${selectedUser.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          role: draftRole,
          permissionGroupIds: draftGroupIds,
          permissionOverrides: draftOverrides,
        }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setSuccess(
        res.data.message ??
          `Saved privileges for ${res.data.user.fullName}. Changes are active immediately.`
      );
      await refreshData(selectedUser.id);
    } else if (res.error) {
      setError(res.error);
    }

    setIsSavingUser(false);
  }

  function resetGroupForm() {
    setEditingGroupId(null);
    setGroupName("");
    setGroupDescription("");
    setGroupPermissions(createEmptyPermissions());
  }

  function startEditGroup(group: PermissionGroupDto) {
    setEditingGroupId(group.id);
    setGroupName(group.name);
    setGroupDescription(group.description);
    setGroupPermissions(group.permissions);
    setError(null);
    setSuccess(null);
  }

  function toggleGroupPermission(page: PageKey, action: PermissionAction) {
    setGroupPermissions((prev) => {
      const current = prev[page][action];
      const nextVal = !current;
      const updatedPage = { ...prev[page], [action]: nextVal };

      if (action !== "view" && nextVal) {
        updatedPage.view = true;
      } else if (action === "view" && !nextVal) {
        updatedPage.create = false;
        updatedPage.edit = false;
        updatedPage.delete = false;
      }

      return { ...prev, [page]: updatedPage };
    });
  }

  async function handleSaveGroup(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSavingGroup(true);

    const url = editingGroupId
      ? `/api/admin/groups/${editingGroupId}`
      : "/api/admin/groups";
    const method = editingGroupId ? "PATCH" : "POST";

    const res = await workspaceFetch<{ message?: string }>(
      url,
      {
        method,
        body: JSON.stringify({
          name: groupName,
          description: groupDescription,
          permissions: groupPermissions,
        }),
      },
      handleUnauthorized
    );

    if (res.ok) {
      setSuccess(
        res.data?.message ??
          (editingGroupId ? "Permission group updated." : "Permission group created.")
      );
      resetGroupForm();
      await refreshData(selectedUserId);
    } else if (res.error) {
      setError(res.error);
    }

    setIsSavingGroup(false);
  }

  async function handleDeleteGroup(groupId: string) {
    setError(null);
    setSuccess(null);
    setDeletingGroupId(groupId);

    const res = await workspaceFetch<{ message?: string }>(
      `/api/admin/groups/${groupId}`,
      { method: "DELETE" },
      handleUnauthorized
    );

    if (res.ok) {
      setSuccess(res.data?.message ?? "Permission group deleted.");
      if (editingGroupId === groupId) resetGroupForm();
      await refreshData(selectedUserId);
    } else if (res.error) {
      setError(res.error);
    }

    setDeletingGroupId(null);
  }

  const canShowGroupForm =
    (editingGroupId !== null && permissions.edit) ||
    (editingGroupId === null && permissions.create);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-5 border-b border-slate-200 pb-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-700 text-white shadow-lg shadow-violet-500/20 ring-4 ring-violet-50">
            <KeyIcon className="h-5 w-5" />
          </span>
          <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-700">Security controls</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
            Permission management
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Assign user roles, manage Permission Groups, and configure per-page
            View / Create / Edit / Delete privileges.
          </p>
          </div>
        </div>

        <div className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
              activeTab === "users"
                ? "bg-gradient-to-r from-violet-600 to-blue-700 text-white shadow-md shadow-blue-900/15"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <UsersIcon className="h-4 w-4" />
            <span>User Privileges ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("groups")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
              activeTab === "groups"
                ? "bg-gradient-to-r from-violet-600 to-blue-700 text-white shadow-md shadow-blue-900/15"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <KeyIcon className="h-4 w-4" />
            <span>Permission Groups ({groups.length})</span>
          </button>
        </div>
      </header>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-14 text-sm text-slate-500">
          <SpinnerIcon />
          <span>Loading users and permission groups…</span>
        </div>
      ) : activeTab === "users" ? (
        <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
          {/* Left: Searchable User Selector */}
          <aside className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.025]">
            <input
              type="search"
              placeholder="Search users by name or email…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />

            <ul className="max-h-[560px] space-y-2 overflow-y-auto pr-0.5">
              {filteredUsers.map((user) => {
                const isSelected = user.id === selectedUserId;
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => {
                        applySelectedUser(user);
                        setError(null);
                        setSuccess(null);
                      }}
                      className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? "border-blue-300 bg-blue-50 shadow-sm ring-2 ring-blue-500/15"
                          : "border-transparent bg-slate-50 hover:border-slate-200 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-slate-950">
                          {user.fullName}
                        </span>
                        <span className="shrink-0 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-800 ring-1 ring-blue-100">
                          {ROLE_LABELS[user.role]}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-600">
                        {user.email}
                      </p>
                      {user.permissionGroupIds.length > 0 ? (
                        <p className="mt-1 text-[11px] text-sky-700">
                          {user.permissionGroupIds.length} group
                          {user.permissionGroupIds.length > 1 ? "s" : ""} assigned
                        </p>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Right: Selected User Privileges Editor */}
          {selectedUser ? (
            <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {selectedUser.fullName}
                  </h2>
                  <p className="text-sm text-slate-500">{selectedUser.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="user-role-select"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Role
                  </label>
                  <select
                    id="user-role-select"
                    disabled={!canModifySelectedUser}
                    value={draftRole}
                    onChange={(e) =>
                      setDraftRole(e.target.value as AssignableRole)
                    }
                    className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
                  >
                    {ASSIGNABLE_ROLES.map((roleOption) => (
                      <option
                        key={roleOption}
                        value={roleOption}
                        disabled={
                          roleOption === "admin" && currentUserRole !== "admin"
                        }
                      >
                        {ROLE_LABELS[roleOption]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Permission Groups Assignment */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Assigned Permission Groups
                </h3>
                {groups.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No permission groups created yet. Switch to the Permission
                    Groups tab to create one.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {groups.map((group) => {
                      const isChecked = draftGroupIds.includes(group.id);
                      return (
                        <label
                          key={group.id}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition-colors ${
                            isChecked
                              ? "border-sky-300 bg-sky-50/60"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!canModifySelectedUser}
                            checked={isChecked}
                            onChange={() => toggleUserGroup(group.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">
                              {group.name}
                            </p>
                            {group.description ? (
                              <p className="text-xs text-slate-500">
                                {group.description}
                              </p>
                            ) : null}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Page-Level CRUD Matrix */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Page-Level CRUD Permissions
                    </h3>
                    <p className="text-xs text-slate-500">
                      Toggle individual permissions to grant or revoke access
                      beyond the user&apos;s role and groups.
                    </p>
                  </div>
                  {canModifySelectedUser &&
                  Object.keys(draftOverrides).length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setDraftOverrides({})}
                      className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Reset Overrides
                    </button>
                  ) : null}
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      <tr>
                        <th className="px-4 py-3">Page</th>
                        {PERMISSION_ACTIONS.map((action) => (
                          <th key={action} className="px-3 py-3 text-center">
                            {action}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {PAGE_DEFINITIONS.map((page) => (
                        <tr key={page.key} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">
                              {page.label}
                            </p>
                            <p className="text-xs text-slate-400">
                              {page.href}
                            </p>
                          </td>
                          {PERMISSION_ACTIONS.map((action) => {
                            const checked = liveEffective[page.key][action];
                            const source = getCellSource(
                              draftRole,
                              selectedGroupPermissions,
                              draftOverrides,
                              page.key,
                              action
                            );
                            const badge = SOURCE_BADGES[source];
                            const lockedAdminCell =
                              draftRole === "admin" &&
                              (page.key === "permissions" ||
                                (page.key === "dashboard" && action === "view"));
                            const lockedNonAdminPermissions =
                              draftRole !== "admin" && page.key === "permissions";

                            return (
                              <td
                                key={action}
                                className="px-3 py-3 text-center align-middle"
                              >
                                <div className="inline-flex flex-col items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={
                                      !canModifySelectedUser ||
                                      lockedAdminCell ||
                                      lockedNonAdminPermissions
                                    }
                                    aria-label={`${page.label} ${action}`}
                                    aria-pressed={checked}
                                    onClick={() =>
                                      toggleUserAction(page.key, action)
                                    }
                                    className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                      checked
                                        ? "border-sky-600 bg-sky-600 text-white"
                                        : "border-slate-300 bg-white text-transparent hover:border-sky-400"
                                    }`}
                                  >
                                    <CheckIcon className="h-3.5 w-3.5" />
                                  </button>
                                  {badge ? (
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${badge.classes}`}
                                    >
                                      {badge.label}
                                    </span>
                                  ) : (
                                    <span className="h-4" />
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {canModifySelectedUser ? (
                <div className="flex justify-end pt-2">
                  <div className="w-full sm:w-52">
                    <Button
                      type="button"
                      isLoading={isSavingUser}
                      loadingText="Saving…"
                      onClick={handleSaveUserPrivileges}
                    >
                      Save User Privileges
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Select a user to view or edit privileges.
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          {/* Left: Existing Permission Groups */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-slate-950">
              Configured Permission Groups
            </h2>

            {groups.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                No permission groups yet. Create one using the form.
              </div>
            ) : (
              groups.map((group) => {
                const summary = summarizeGroupPermissions(group.permissions);
                return (
                  <div
                    key={group.id}
                    className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900">
                            {group.name}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {group.memberCount} member
                            {group.memberCount === 1 ? "" : "s"}
                          </span>
                        </div>
                        {group.description ? (
                          <p className="mt-1 text-xs text-slate-500">
                            {group.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        {permissions.edit ? (
                          <button
                            type="button"
                            onClick={() => startEditGroup(group)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        ) : null}

                        {permissions.delete ? (
                          <button
                            type="button"
                            disabled={deletingGroupId === group.id}
                            onClick={() => handleDeleteGroup(group.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {summary.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {summary.map((item) => (
                          <span
                            key={item}
                            className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400">
                        No page permissions enabled in this group.
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Right: Create / Edit Permission Group Form */}
          {canShowGroupForm ? (
            <form
              onSubmit={handleSaveGroup}
              className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025] sm:p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <PlusIcon className="h-4 w-4 text-sky-600" />
                  {editingGroupId
                    ? "Edit Permission Group"
                    : "Create Permission Group"}
                </h2>
                {editingGroupId ? (
                  <button
                    type="button"
                    onClick={resetGroupForm}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-800"
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Group name (e.g. Report Contributors)"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Description (optional)"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[440px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    <tr>
                      <th className="px-4 py-2.5">Page</th>
                      {PERMISSION_ACTIONS.map((action) => (
                        <th key={action} className="px-2.5 py-2.5 text-center">
                          {action}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PAGE_DEFINITIONS.map((page) => (
                      <tr key={page.key}>
                        <td className="px-4 py-2.5 font-medium text-slate-800">
                          {page.label}
                          {page.key === "permissions" ? (
                            <span className="ml-2 text-[10px] font-normal text-slate-400">
                              Admin only
                            </span>
                          ) : null}
                        </td>
                        {PERMISSION_ACTIONS.map((action) => {
                          const checked = groupPermissions[page.key][action];
                          return (
                            <td
                              key={action}
                              className="px-2.5 py-2.5 text-center"
                            >
                              <input
                                type="checkbox"
                                aria-label={`${page.label} ${action}`}
                                checked={checked}
                                disabled={page.key === "permissions"}
                                onChange={() =>
                                  toggleGroupPermission(page.key, action)
                                }
                                className="h-4 w-4 cursor-pointer rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Button
                type="submit"
                isLoading={isSavingGroup}
                loadingText="Saving group…"
              >
                {editingGroupId
                  ? "Update Permission Group"
                  : "Create Permission Group"}
              </Button>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
