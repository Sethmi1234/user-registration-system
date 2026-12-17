import type { InputHTMLAttributes, ReactNode } from "react";
import { CheckIcon } from "./icons";

interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  id: string;
  label: ReactNode;
  error?: string;
}

/** Accessible custom-styled checkbox built on a native input. */
export function Checkbox({ id, label, error, className = "", ...props }: CheckboxProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="group flex cursor-pointer items-start gap-3">
        <span className="relative mt-0.5 flex h-5 w-5 shrink-0">
          <input
            id={id}
            type="checkbox"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className={`peer h-5 w-5 cursor-pointer appearance-none rounded-md border-2 bg-white transition-colors checked:border-sky-500 checked:bg-gradient-to-br checked:from-sky-400 checked:to-blue-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60 ${
              error ? "border-red-400" : "border-slate-300 group-hover:border-sky-400"
            } ${className}`}
            {...props}
          />
          <CheckIcon className="pointer-events-none absolute inset-0 m-auto h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
        </span>
        <span className="text-sm leading-relaxed text-slate-500">{label}</span>
      </label>

      {error ? (
        <p id={errorId} role="alert" className="pl-8 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
