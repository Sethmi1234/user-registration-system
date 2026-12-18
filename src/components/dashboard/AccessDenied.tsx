import Link from "next/link";
import { getButtonClasses } from "@/components/ui/Button";
import { ShieldAlertIcon } from "@/components/ui/icons";

interface AccessDeniedProps {
  pageLabel: string;
}

/** Server-enforced unauthorized view shown when a user lacks `view` permission. */
export function AccessDenied({ pageLabel }: AccessDeniedProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50/60 p-6 text-center sm:p-8"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
        <ShieldAlertIcon className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">
        Access Restricted (403)
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        You do not have permission to view the{" "}
        <span className="font-semibold text-slate-900">{pageLabel}</span> page.
        Contact an Administrator if you need access.
      </p>
      <div className="mt-6">
        <Link href="/dashboard" className={getButtonClasses("primary")}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
