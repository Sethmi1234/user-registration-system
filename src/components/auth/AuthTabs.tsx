"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Register" },
] as const;

/** Segmented switch between the sign-in and registration pages. */
export function AuthTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Authentication" className="flex rounded-xl bg-slate-100 p-1">
      {TABS.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
              isActive
                ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/30"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
