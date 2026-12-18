"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EditIcon, PlusIcon, SpinnerIcon, TrashIcon } from "@/components/ui/icons";
import {
  type PageCrudPermissions,
  ROLE_LABELS,
  type UserRole,
} from "@/lib/permissions";
import { workspaceFetch } from "@/lib/workspace-fetch";

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface UsersWorkspaceProps {
  permissions: PageCrudPermissions;
  currentUserId: string;
}

export function UsersWorkspace({
  permissions,
  currentUserId,
}: UsersWorkspaceProps) {
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?expired=1");
    router.refresh();
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    workspaceFetch<{ users: UserRow[] }>(
      "/api/users",
      { method: "GET" },
      handleUnauthorized
    ).then((res) => {
      if (cancelled) return;
      if (res.ok && res.data) {
        setUsers(res.data.users);
      } else if (res.error) {
        setError(res.error);
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [handleUnauthorized]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsCreating(true);

    const res = await workspaceFetch<{ message?: string; user: UserRow }>(
      "/api/users",
      {
        method: "POST",
        body: JSON.stringify({ fullName, email, password }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setUsers((prev) => [res.data!.user, ...prev]);
      setFullName("");
      setEmail("");
      setPassword("");
      setSuccess(res.data.message ?? "Staff user created.");
    } else if (res.error) {
      setError(res.error);
    }

    setIsCreating(false);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setSuccess(null);
    setBusyId(id);

    const res = await workspaceFetch<{ message?: string; user: UserRow }>(
      `/api/users/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ fullName: editingName }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setUsers((prev) =>
        prev.map((user) => (user.id === id ? res.data!.user : user))
      );
      setEditingId(null);
      setSuccess(res.data.message ?? "User updated.");
    } else if (res.error) {
      setError(res.error);
    }

    setBusyId(null);
  }

  async function handleDelete(id: string) {
    setError(null);
    setSuccess(null);
    setBusyId(id);

    const res = await workspaceFetch<{ message?: string }>(
      `/api/users/${id}`,
      { method: "DELETE" },
      handleUnauthorized
    );

    if (res.ok) {
      setUsers((prev) => prev.filter((user) => user.id !== id));
      setSuccess(res.data?.message ?? "User deleted.");
    } else if (res.error) {
      setError(res.error);
    }

    setBusyId(null);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Users
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage staff directory accounts. Controls reflect your page-level
            CRUD permissions.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold uppercase tracking-wide">
          {(["view", "create", "edit", "delete"] as const).map((action) => (
            <span
              key={action}
              className={`rounded-full px-2.5 py-0.5 ${
                permissions[action]
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              {action}
            </span>
          ))}
        </div>
      </header>

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      {permissions.create ? (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
        >
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <PlusIcon className="h-4 w-4 text-sky-600" />
            Add Staff User
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <input
              type="password"
              required
              placeholder="Strong password (8+ chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="mt-3 sm:w-48">
            <Button type="submit" isLoading={isCreating} loadingText="Creating…">
              Create Staff User
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <SpinnerIcon />
            <span>Loading users…</span>
          </div>
        ) : users.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No user accounts found.
          </p>
        ) : (
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                {(permissions.edit || permissions.delete) ? (
                  <th className="px-4 py-3 text-right">Actions</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {users.map((user) => {
                const isEditing = editingId === user.id;
                const isBusy = busyId === user.id;
                const isSelf = user.id === currentUserId;
                const isAdmin = user.role === "admin";

                return (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="h-9 w-full max-w-xs rounded-lg border border-sky-400 px-2.5 text-sm focus:outline-none"
                        />
                      ) : (
                        <span>
                          {user.fullName}
                          {isSelf ? (
                            <span className="ml-2 text-xs text-slate-400">
                              (You)
                            </span>
                          ) : null}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-700">
                        {ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    {(permissions.edit || permissions.delete) ? (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {permissions.edit ? (
                            isEditing ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleSaveEdit(user.id)}
                                  className="cursor-pointer rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingId(user.id);
                                  setEditingName(user.fullName);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700"
                              >
                                <EditIcon className="h-3.5 w-3.5" />
                                Edit
                              </button>
                            )
                          ) : null}

                          {permissions.delete ? (
                            <button
                              type="button"
                              disabled={isBusy || isSelf || isAdmin}
                              title={
                                isSelf
                                  ? "Cannot delete your own account"
                                  : isAdmin
                                    ? "Admin accounts cannot be deleted here"
                                    : "Delete user"
                              }
                              onClick={() => handleDelete(user.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
