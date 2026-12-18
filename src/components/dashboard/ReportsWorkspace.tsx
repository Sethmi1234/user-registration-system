"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EditIcon, PlusIcon, SpinnerIcon, TrashIcon } from "@/components/ui/icons";
import type { PageCrudPermissions } from "@/lib/permissions";
import { workspaceFetch } from "@/lib/workspace-fetch";

type ReportStatus = "draft" | "published" | "archived";

interface ReportRow {
  id: string;
  title: string;
  summary: string;
  status: ReportStatus;
  createdByName: string;
  updatedAt: string;
}

const STATUS_BADGES: Record<ReportStatus, string> = {
  draft: "border-slate-200 bg-slate-100 text-slate-700",
  published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  archived: "border-amber-200 bg-amber-50 text-amber-700",
};

export function ReportsWorkspace({
  permissions,
}: {
  permissions: PageCrudPermissions;
}) {
  const router = useRouter();
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<ReportStatus>("draft");
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editStatus, setEditStatus] = useState<ReportStatus>("draft");
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    router.replace("/login?expired=1");
    router.refresh();
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    workspaceFetch<{ reports: ReportRow[] }>(
      "/api/reports",
      { method: "GET" },
      handleUnauthorized
    ).then((res) => {
      if (cancelled) return;
      if (res.ok && res.data) {
        setReports(res.data.reports);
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

    const res = await workspaceFetch<{ message?: string; report: ReportRow }>(
      "/api/reports",
      {
        method: "POST",
        body: JSON.stringify({ title, summary, status }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setReports((prev) => [res.data!.report, ...prev]);
      setTitle("");
      setSummary("");
      setStatus("draft");
      setSuccess(res.data.message ?? "Report created.");
    } else if (res.error) {
      setError(res.error);
    }

    setIsCreating(false);
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    setSuccess(null);
    setBusyId(id);

    const res = await workspaceFetch<{ message?: string; report: ReportRow }>(
      `/api/reports/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          title: editTitle,
          summary: editSummary,
          status: editStatus,
        }),
      },
      handleUnauthorized
    );

    if (res.ok && res.data) {
      setReports((prev) =>
        prev.map((item) => (item.id === id ? res.data!.report : item))
      );
      setEditingId(null);
      setSuccess(res.data.message ?? "Report updated.");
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
      `/api/reports/${id}`,
      { method: "DELETE" },
      handleUnauthorized
    );

    if (res.ok) {
      setReports((prev) => prev.filter((item) => item.id !== id));
      setSuccess(res.data?.message ?? "Report deleted.");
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
            Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, review, and manage operational reports according to your
            page permissions.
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
            New Report
          </h2>
          <div className="grid gap-3 sm:grid-cols-[1.5fr_2fr_1fr]">
            <input
              type="text"
              required
              placeholder="Report title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="Short summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ReportStatus)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="mt-3 sm:w-44">
            <Button type="submit" isLoading={isCreating} loadingText="Saving…">
              Create Report
            </Button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 py-12 text-sm text-slate-500">
            <SpinnerIcon />
            <span>Loading reports…</span>
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 py-10 text-center text-sm text-slate-500">
            No reports yet.{permissions.create ? " Create the first one above." : ""}
          </div>
        ) : (
          reports.map((report) => {
            const isEditing = editingId === report.id;
            const isBusy = busyId === report.id;

            return (
              <div
                key={report.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="h-10 rounded-xl border border-sky-400 px-3 text-sm focus:outline-none"
                      />
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as ReportStatus)
                        }
                        className="h-10 rounded-xl border border-sky-400 px-3 text-sm focus:outline-none"
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={editSummary}
                      onChange={(e) => setEditSummary(e.target.value)}
                      className="h-10 w-full rounded-xl border border-sky-400 px-3 text-sm focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveEdit(report.id)}
                        className="cursor-pointer rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900">
                          {report.title}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_BADGES[report.status]}`}
                        >
                          {report.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{report.summary}</p>
                      <p className="text-xs text-slate-400">
                        Author: {report.createdByName}
                      </p>
                    </div>

                    {(permissions.edit || permissions.delete) ? (
                      <div className="flex items-center gap-2">
                        {permissions.edit ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setEditingId(report.id);
                              setEditTitle(report.title);
                              setEditSummary(report.summary);
                              setEditStatus(report.status);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        ) : null}

                        {permissions.delete ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(report.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
