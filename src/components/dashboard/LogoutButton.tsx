"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOutIcon, SpinnerIcon } from "@/components/ui/icons";

/** Logs the user out immediately by revoking the server session and clearing the cookie. */
export function LogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login?loggedOut=1");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut}
      aria-busy={isLoggingOut}
      className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isLoggingOut ? (
        <>
          <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
          <span>Signing out…</span>
        </>
      ) : (
        <>
          <LogOutIcon className="h-4 w-4 text-slate-500" />
          <span>Logout</span>
        </>
      )}
    </button>
  );
}
