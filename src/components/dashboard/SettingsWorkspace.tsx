"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EditIcon, PlusIcon, SpinnerIcon, TrashIcon } from "@/components/ui/icons";
import type { PageCrudPermissions } from "@/lib/permissions";
import { workspaceFetch } from "@/lib/workspace-fetch";

interface SettingRow {
  id: string;
  key: string;
  value: string;
  description: string;
  updatedByName: string;
}

export function SettingsWorkspace({
  permissions,
}: {
  permissions: PageCrudPermissions;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?expired=1");
    router.refresh();
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    workspaceFetch<{ settings: SettingRow[] }>(
      "/api/settings",
      { method: "GET" },
      handleUnauthorized
    ).then((res) => {
      if (cancelled) return;
      if (res.ok && res.data) {
        setSettings(res.data.settings);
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

    const res = await workspaceFetch<{ message?: string; setting: SettingRow }>(
      "/api/settings",
      {
        method: "POST",
        body: JSON.stringify({ key, value, description }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setSettings((prev) => [...prev, res.data!.setting]);
      setKey("");
      setValue("");
      setDescription("");
      setSuccess(res.data.message ?? "Setting created.");
    } else if (res.error) {
      setError(res.error);
    }

    setIsCreating(false);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setSuccess(null);
    setBusyId(id);

    const res = await workspaceFetch<{ message?: string; setting: SettingRow }>(
      `/api/settings/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          value: editValue,
          description: editDescription,
        }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setSettings((prev) =>
        prev.map((item) => (item.id === id ? res.data!.setting : item))
      );
      setEditingId(null);
      setSuccess(res.data.message ?? "Setting updated.");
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
      `/api/settings/${id}`,
      { method: "DELETE" },
      handleUnauthorized
    );

    if (res.ok) {
      setSettings((prev) => prev.filter((item) => item.id !== id));
      setSuccess(res.data?.message ?? "Setting deleted.");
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
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Application configuration parameters protected by page-level CRUD
            rules.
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
            Add Setting
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Key (e.g. app.maintenance)"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="mt-3 sm:w-44">
            <Button type="submit" isLoading={isCreating} loadingText="Saving…">
              Create Setting
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <SpinnerIcon />
            <span>Loading settings…</span>
          </div>
        ) : settings.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No settings configured yet.
          </p>
        ) : (
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Description</th>
                {(permissions.edit || permissions.delete) ? (
                  <th className="px-4 py-3 text-right">Actions</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {settings.map((setting) => {
                const isEditing = editingId === setting.id;
                const isBusy = busyId === setting.id;

                return (
                  <tr key={setting.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {setting.key}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="h-9 w-full rounded-lg border border-sky-400 px-2.5 text-sm focus:outline-none"
                        />
                      ) : (
                        setting.value
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="h-9 w-full rounded-lg border border-sky-400 px-2.5 text-sm focus:outline-none"
                        />
                      ) : (
                        setting.description || "—"
                      )}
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
                                  onClick={() => handleSaveEdit(setting.id)}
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
                                  setEditingId(setting.id);
                                  setEditValue(setting.value);
                                  setEditDescription(setting.description);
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
                              disabled={isBusy}
                              onClick={() => handleDelete(setting.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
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
