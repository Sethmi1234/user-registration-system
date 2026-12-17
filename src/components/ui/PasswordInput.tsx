"use client";

import { useState } from "react";
import { FormField, type FormFieldProps } from "./FormField";
import { EyeIcon, EyeOffIcon, LockIcon } from "./icons";

type PasswordInputProps = Omit<
  FormFieldProps,
  "type" | "trailingElement" | "leadingIcon"
>;

/** Password field with an accessible show/hide toggle. */
export function PasswordInput(props: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FormField
      {...props}
      type={isVisible ? "text" : "password"}
      leadingIcon={<LockIcon />}
      trailingElement={
        <button
          type="button"
          onClick={() => setIsVisible((prev) => !prev)}
          disabled={props.disabled}
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}
