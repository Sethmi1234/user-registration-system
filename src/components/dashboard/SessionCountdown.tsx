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

const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getColorClasses(remainingSeconds: number) {
  if (remainingSeconds <= 5) {
    return {
      stroke: "stroke-red-500",
      text: "text-red-600",
      badge: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (remainingSeconds <= 10) {
    return {
      stroke: "stroke-amber-500",
      text: "text-amber-600",
      badge: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  return {
    stroke: "stroke-sky-500",
    text: "text-slate-900",
    badge: "border-sky-200 bg-sky-50 text-sky-700",
  };
}

/**
 * Displays a live 30-second countdown synchronized to the server's fixed
 * `expiresAt` timestamp. Refreshing never resets the timer, and reaching 0
 * triggers server logout + redirect to `/login?expired=1`.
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
          `Server verified: ${Math.ceil(nextRemaining / 1000)}s remaining`
        );
      }
    } catch {
      setVerifyMessage("Unable to reach server right now.");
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
    <div className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-white to-sky-50 p-4 shadow-sm shadow-blue-900/[0.03] sm:p-6">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-sky-400 to-blue-700" />
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-5">
        <div className="relative mx-auto h-24 w-24 shrink-0 sm:mx-0">
          <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90">
            <circle
              cx="48"
              cy="48"
              r={RING_RADIUS}
              fill="none"
              className="stroke-slate-200"
              strokeWidth="7"
            />
            <circle
              cx="48"
              cy="48"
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
              className={`font-mono text-2xl font-bold tabular-nums ${colors.text}`}
            >
              {remainingSeconds}s
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              left
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Session security</p>
            <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-950">Your active session</h2>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colors.badge}`}
            >
              <ClockIcon className="h-3.5 w-3.5" />
              {durationSeconds}s fixed limit
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <ShieldCheckIcon className="h-3.5 w-3.5" />
              Server-enforced
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-700">
            Session started at{" "}
            <span
              suppressHydrationWarning
              className="font-mono font-medium text-slate-900"
            >
              {startedAtTime}
            </span>
            . Refreshing the page will not reset this timer.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 sm:justify-start">
            <button
              type="button"
              onClick={handleServerVerify}
              disabled={isVerifying}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-sky-300 hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:py-1.5"
            >
              {isVerifying ? (
                <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCwIcon className="h-3.5 w-3.5" />
              )}
              <span>Verify session on server</span>
            </button>

            {verifyMessage ? (
              <span
                role="status"
                className="text-xs font-medium text-emerald-700"
              >
                {verifyMessage}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
