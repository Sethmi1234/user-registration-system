"use client";

import { useState } from "react";
import {
  ClockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SpinnerIcon,
} from "@/components/ui/icons";
import { useSessionExpiryTimer } from "@/hooks/useSessionExpiryTimer";

interface SessionCountdownProps {
  expiresAtIso: string;
  serverNowIso: string;
  createdAtIso: string;
  durationSeconds: number;
}

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getColorClasses(remainingSeconds: number) {
  if (remainingSeconds <= 5) {
    return {
      stroke: "stroke-red-500",
      text: "text-red-600",
      bar: "bg-red-500",
      badge: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (remainingSeconds <= 10) {
    return {
      stroke: "stroke-amber-500",
      text: "text-amber-600",
      bar: "bg-amber-500",
      badge: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    stroke: "stroke-sky-500",
    text: "text-slate-900",
    bar: "bg-gradient-to-r from-sky-500 to-blue-600",
    badge: "border-sky-200 bg-sky-50 text-sky-700",
  };
}

/**
 * Compact, high-clarity 30-second session countdown card synchronized to the
 * server's fixed `expiresAt` timestamp.
 */
export function SessionCountdown({
  expiresAtIso,
  serverNowIso,
  createdAtIso,
  durationSeconds,
}: SessionCountdownProps) {
  const {
    remainingMs,
    remainingSeconds,
    triggerExpired,
    syncWithServerRemaining,
  } = useSessionExpiryTimer({ expiresAtIso, serverNowIso, autoRedirect: true });

  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  async function handleServerVerify() {
    if (isVerifying) return;
    setIsVerifying(true);
    setVerifyMessage(null);

    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      if (!response.ok) {
        await triggerExpired();
        return;
      }

      const data = (await response.json()) as {
        session?: { remainingMs?: number };
      };
      const serverRemaining = data.session?.remainingMs;
      if (typeof serverRemaining === "number") {
        const nextRemaining = syncWithServerRemaining(serverRemaining);
        if (nextRemaining <= 0) return;

        setVerifyMessage(
          `Verified on server: ${Math.ceil(nextRemaining / 1000)}s left`
        );
      }
    } catch {
      setVerifyMessage("Unable to reach server.");
    } finally {
      setIsVerifying(false);
    }
  }

  const totalMs = durationSeconds * 1000;
  const progress = Math.max(0, Math.min(1, remainingMs / totalMs));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  const colors = getColorClasses(remainingSeconds);

  const startedAtTime = new Date(createdAtIso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <ClockIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Session Timeout</h2>
            <p className="text-[11px] text-slate-500">
              Started at{" "}
              <span suppressHydrationWarning className="font-mono font-medium">
                {startedAtTime}
              </span>
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${colors.badge}`}
        >
          <ShieldCheckIcon className="h-3 w-3" />
          {durationSeconds}s fixed
        </span>
      </div>

      <div className="my-5 flex items-center gap-5">
        <div className="relative h-22 w-22 shrink-0">
          <svg viewBox="0 0 88 88" className="h-22 w-22 -rotate-90">
            <circle
              cx="44"
              cy="44"
              r={RING_RADIUS}
              fill="none"
              className="stroke-slate-100"
              strokeWidth="7"
            />
            <circle
              cx="44"
              cy="44"
              r={RING_RADIUS}
              fill="none"
              className={`transition-[stroke-dashoffset,stroke] duration-200 ${colors.stroke}`}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-mono text-2xl font-bold tabular-nums leading-none ${colors.text}`}
            >
              {remainingSeconds}s
            </span>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
              remaining
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-200 ${colors.bar}`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            Enforced strictly on the server. Refreshing this page will not reset
            the 30-second countdown.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={handleServerVerify}
          disabled={isVerifying}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {isVerifying ? (
            <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCwIcon className="h-3.5 w-3.5" />
          )}
          <span>Verify on server</span>
        </button>

        {verifyMessage ? (
          <span
            role="status"
            className="text-xs font-medium text-emerald-700"
          >
            {verifyMessage}
          </span>
        ) : (
          <span className="text-[11px] font-medium text-slate-400">
            Auto sign-out at 0s
          </span>
        )}
      </div>
    </div>
  );
}
