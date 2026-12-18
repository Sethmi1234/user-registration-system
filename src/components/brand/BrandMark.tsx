import { ShieldCheckIcon } from "@/components/ui/icons";

/** Small product logo used in the auth card and dashboard header. */
export function BrandMark() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 text-white shadow-lg shadow-sky-500/25">
        <ShieldCheckIcon className="h-5 w-5" />
      </div>
      <span className="text-base font-bold tracking-tight text-slate-950 sm:text-lg">
        AuthPortal
      </span>
    </div>
  );
}
