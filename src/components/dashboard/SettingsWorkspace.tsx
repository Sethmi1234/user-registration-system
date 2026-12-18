"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EditIcon, PlusIcon, SettingsIcon, SpinnerIcon, TrashIcon } from "@/components/ui/icons";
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
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-700 text-white shadow-lg shadow-indigo-500/20 ring-4 ring-indigo-50">
            <SettingsIcon className="h-5 w-5" />
          </span>
          <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Workspace configuration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
            Settings
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Application configuration parameters protected by page-level CRUD
            rules.
          </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wide">
          {(["view", "create", "edit", "delete"] as const).map((action) => (
            <span
              key={action}
              className={`rounded-full px-2.5 py-0.5 ${
                permissions[action]
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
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
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025] sm:p-6"
        >
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-slate-950">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><PlusIcon className="h-4 w-4" /></span>
            Add a configuration value
          </h2>
          <p className="mb-4 ml-11 text-sm text-slate-600">Values are stored securely and changes are recorded with the editor’s account.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Key (e.g. app.maintenance)"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
            <input
              type="text"
              required
              placeholder="Value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
          <div className="mt-3 sm:w-44">
            <Button type="submit" isLoading={isCreating} loadingText="Saving…">
              Create Setting
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.025]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-950">Configuration values</h2>
            <p className="mt-0.5 text-xs text-slate-600">Current application-wide settings</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">{settings.length} values</span>
        </div>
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
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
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
                  <tr key={setting.id} className="transition-colors hover:bg-indigo-50/30">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-slate-950 sm:px-6">
                      {setting.key}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800 sm:px-6">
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
                    <td className="px-5 py-4 text-slate-700 sm:px-6">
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
                      <td className="px-5 py-4 text-right sm:px-6">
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
