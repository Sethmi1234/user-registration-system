import type { ReactNode } from "react";
import { AlertCircleIcon, CheckCircleIcon, InfoCircleIcon } from "./icons";

type AlertVariant = "error" | "success" | "info";

interface AlertProps {
  variant: AlertVariant;
  title?: string;
  children: ReactNode;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: typeof AlertCircleIcon }
> = {
  error: {
    container: "border-red-200 bg-red-50 text-red-800",
    iconColor: "text-red-600",
    Icon: AlertCircleIcon,
  },
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-800",
    iconColor: "text-emerald-600",
    Icon: CheckCircleIcon,
  },
  info: {
    container: "border-slate-200 bg-slate-50 text-slate-700",
    iconColor: "text-slate-500",
    Icon: InfoCircleIcon,
  },
};

export function Alert({ variant, title, children }: AlertProps) {
  const role = variant === "error" ? "alert" : "status";
  const { container, iconColor, Icon } = VARIANT_CONFIG[variant];

  return (
    <div
      role={role}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${container}`}
    >
      <span className={`mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
