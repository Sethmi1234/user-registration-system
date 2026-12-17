import { ShieldCheckIcon } from "@/components/ui/icons";

/** Small product logo used in the auth card and dashboard header. */
export function BrandMark() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-md shadow-sky-500/30">
        <ShieldCheckIcon className="h-4.5 w-4.5" />
      </div>
      <span className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
        AuthPortal
      </span>
    </div>
  );
}
