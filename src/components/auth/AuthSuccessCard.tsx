import Link from "next/link";
import type { ReactNode } from "react";
import { getButtonClasses } from "@/components/ui/Button";
import { CheckIcon, MailIcon } from "@/components/ui/icons";

type SuccessAction =
  | { kind: "link"; href: string; label: ReactNode }
  | { kind: "button"; onClick: () => void; label: ReactNode };

interface AuthSuccessCardProps {
  heading: string;
  message: string;
  emailLabel: string;
  email: string;
  badge?: string;
  primaryAction: SuccessAction;
  secondaryAction?: { onClick: () => void; label: string };
}

/** Shared confirmation screen rendered after successful registration or sign-in. */
export function AuthSuccessCard({
  heading,
  message,
  emailLabel,
  email,
  badge,
  primaryAction,
  secondaryAction,
}: AuthSuccessCardProps) {
  return (
    <div role="status" className="animate-fade-in-up text-center">
      <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-emerald-100" />
        <span className="absolute inset-2 animate-ping rounded-full bg-emerald-200/60 [animation-iteration-count:2]" />
        <span className="relative flex h-14 w-14 animate-scale-in items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/30">
          <CheckIcon className="h-7 w-7" />
        </span>
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        {heading}
      </h1>
      <p className="mt-2 text-sm text-slate-500">{message}</p>

      <div className="mx-auto mt-6 flex w-full max-w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left sm:max-w-xs">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-sky-500 shadow-xs ring-1 ring-slate-200">
          <MailIcon />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-500">{emailLabel}</p>
          <p className="truncate text-sm font-medium text-slate-900">{email}</p>
        </div>
        {badge ? (
          <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="mt-8 space-y-3">
        {primaryAction.kind === "link" ? (
          <Link href={primaryAction.href} className={getButtonClasses("primary")}>
            {primaryAction.label}
          </Link>
        ) : (
          <button
            type="button"
            onClick={primaryAction.onClick}
            className={getButtonClasses("primary")}
          >
            {primaryAction.label}
          </button>
        )}

        {secondaryAction ? (
          <button
            type="button"
            onClick={secondaryAction.onClick}
            className="w-full cursor-pointer text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
          >
            {secondaryAction.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}
