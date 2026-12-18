"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface UseSessionExpiryTimerOptions {
  expiresAtIso: string;
  serverNowIso: string;
  autoRedirect?: boolean;
}

/**
 * Shared client countdown synced to server timestamps (`expiresAtIso` & `serverNowIso`).
 * Never resets on page refresh and awaits `/api/auth/logout` before redirecting.
 */
export function useSessionExpiryTimer({
  expiresAtIso,
  serverNowIso,
  autoRedirect = true,
}: UseSessionExpiryTimerOptions) {
  const router = useRouter();

  const initialRemainingMs = Math.max(
    0,
    new Date(expiresAtIso).getTime() - new Date(serverNowIso).getTime()
  );

  const [remainingMs, setRemainingMs] = useState(initialRemainingMs);
  const deadlineRef = useRef<number | null>(null);
  const expiredTriggeredRef = useRef(false);

  const triggerExpired = useCallback(async () => {
    if (expiredTriggeredRef.current) return;
    expiredTriggeredRef.current = true;

    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login?expired=1");
    router.refresh();
  }, [router]);

  useEffect(() => {
    const startRemaining = Math.max(
      0,
      new Date(expiresAtIso).getTime() - new Date(serverNowIso).getTime()
    );
    deadlineRef.current = Date.now() + startRemaining;
    expiredTriggeredRef.current = false;

    function tick() {
      if (deadlineRef.current === null) return;
      const nextRemaining = Math.max(0, deadlineRef.current - Date.now());
      setRemainingMs(nextRemaining);

      if (autoRedirect && nextRemaining <= 0) {
        void triggerExpired();
      }
    }

    tick();
    const intervalId = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [expiresAtIso, serverNowIso, autoRedirect, triggerExpired]);

  const syncWithServerRemaining = useCallback(
    (serverRemainingMs: number) => {
      const serverDeadline = Date.now() + Math.max(0, serverRemainingMs);
      deadlineRef.current =
        deadlineRef.current !== null
          ? Math.min(deadlineRef.current, serverDeadline)
          : serverDeadline;

      const nextRemaining = Math.max(0, deadlineRef.current - Date.now());
      setRemainingMs(nextRemaining);

      if (nextRemaining <= 0) {
        void triggerExpired();
      }
      return nextRemaining;
    },
    [triggerExpired]
  );

  return {
    remainingMs,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    triggerExpired,
    syncWithServerRemaining,
  };
}
