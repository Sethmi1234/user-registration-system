"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EditIcon, FileTextIcon, PlusIcon, SpinnerIcon, TrashIcon } from "@/components/ui/icons";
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
  draft: "border-slate-200 bg-slate-100 text-slate-800",
  published: "border-emerald-200 bg-emerald-50 text-emerald-800",
  archived: "border-amber-200 bg-amber-50 text-amber-900",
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
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-700 text-white shadow-lg shadow-blue-500/20 ring-4 ring-cyan-50">
            <FileTextIcon className="h-5 w-5" />
          </span>
          <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Insights & activity</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
            Reports
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Create, review, and manage operational reports according to your
            page permissions.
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
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><PlusIcon className="h-4 w-4" /></span>
            New Report
          </h2>
          <p className="mb-4 ml-11 text-sm text-slate-600">Add an update for your team. Choose a status before publishing.</p>
          <div className="grid gap-3 sm:grid-cols-[1.5fr_2fr_1fr]">
            <input
              type="text"
              required
              placeholder="Report title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
            <input
              type="text"
              required
              placeholder="Short summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ReportStatus)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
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
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025] transition-shadow hover:shadow-md sm:p-6"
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
                        <h3 className="text-base font-bold text-slate-950">
                          {report.title}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_BADGES[report.status]}`}
                        >
                          {report.status}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-700">{report.summary}</p>
                      <p className="text-xs font-medium text-slate-500">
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
