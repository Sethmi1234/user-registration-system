"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { ArrowRightIcon, MailIcon, SpinnerIcon } from "@/components/ui/icons";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useLoginForm } from "@/hooks/useLoginForm";

export interface LoginNotice {
  variant: "error" | "info" | "success";
  title: string;
  message: string;
}

interface LoginFormProps {
  notice?: LoginNotice;
}

export function LoginForm({ notice }: LoginFormProps) {
  const router = useRouter();
  const {
    values,
    fieldErrors,
    status,
    isSubmitting,
    isFieldValid,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useLoginForm();

  useEffect(() => {
    if (status.type === "success") {
      router.replace("/dashboard");
      router.refresh();
    }
  }, [status.type, router]);

  if (status.type === "success") {
    return (
      <div
        role="status"
        className="flex flex-col items-center justify-center py-12 text-center animate-fade-in-up"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sky-50 text-sky-600">
          <SpinnerIcon className="h-6 w-6 animate-spin" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Signing you in…
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Starting your 30-second session and redirecting to your dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <header className="mb-6 sm:mb-7 lg:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
          Sign in
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Welcome back. Enter your email and password to continue.
        </p>
      </header>

      {status.type === "error" ? (
        <div className="mb-6 animate-fade-in-up">
          <Alert variant="error" title="Sign in failed">
            {status.message}
          </Alert>
        </div>
      ) : notice && status.type === "idle" ? (
        <div className="mb-6 animate-fade-in-up">
          <Alert variant={notice.variant} title={notice.title}>
            {notice.message}
          </Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          id="email"
          name="email"
          type="email"
          label="Email address"
          placeholder="name@example.com"
          autoComplete="email"
          inputMode="email"
          required
          leadingIcon={<MailIcon />}
          disabled={isSubmitting}
          value={values.email}
          onChange={handleChange("email")}
          onBlur={handleBlur("email")}
          error={fieldErrors.email}
          isValid={isFieldValid("email")}
        />

        <PasswordInput
          id="password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          disabled={isSubmitting}
          value={values.password}
          onChange={handleChange("password")}
          onBlur={handleBlur("password")}
          error={fieldErrors.password}
          isValid={isFieldValid("password")}
        />

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Signing in…"
        >
          Sign in
          <ArrowRightIcon />
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-sky-600 transition-colors hover:text-blue-700 hover:underline underline-offset-4"
        >
          Register
        </Link>
      </p>
    </div>
  );
}
