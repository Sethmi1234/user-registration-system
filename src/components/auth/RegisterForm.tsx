"use client";

import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormField } from "@/components/ui/FormField";
import { ArrowRightIcon, MailIcon, UserIcon } from "@/components/ui/icons";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useRegisterForm } from "@/hooks/useRegisterForm";
import { AuthSuccessCard } from "./AuthSuccessCard";

export function RegisterForm() {
  const {
    values,
    fieldErrors,
    status,
    isSubmitting,
    isFieldValid,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
  } = useRegisterForm();

  if (status.type === "success") {
    const firstName = status.data.fullName.trim().split(/\s+/)[0] || "there";

    return (
      <AuthSuccessCard
        heading={`Welcome aboard, ${firstName}!`}
        message={status.data.message}
        emailLabel="Registered email"
        email={status.data.email}
        primaryAction={{
          kind: "link",
          href: "/login",
          label: (
            <>
              Continue to sign in
              <ArrowRightIcon />
            </>
          ),
        }}
        secondaryAction={{
          onClick: reset,
          label: "Register another account",
        }}
      />
    );
  }

  return (
    <div className="w-full">
      <header className="mb-6 sm:mb-7 lg:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
          Register
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Create your account to get started. All fields are required.
        </p>
      </header>

      {status.type === "error" ? (
        <div className="mb-6 animate-fade-in-up">
          <Alert variant="error" title="Registration unsuccessful">
            {status.message}
          </Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5 lg:space-y-6">
        <FormField
          id="fullName"
          name="fullName"
          type="text"
          label="Full name"
          placeholder="Enter your full name"
          autoComplete="name"
          required
          leadingIcon={<UserIcon />}
          disabled={isSubmitting}
          value={values.fullName}
          onChange={handleChange("fullName")}
          onBlur={handleBlur("fullName")}
          error={fieldErrors.fullName}
          isValid={isFieldValid("fullName")}
        />

        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          placeholder="Enter your email"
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

        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 lg:gap-6">
          <PasswordInput
            id="password"
            name="password"
            label="Password"
            placeholder="••••••••"
            autoComplete="new-password"
            required
            disabled={isSubmitting}
            value={values.password}
            onChange={handleChange("password")}
            onBlur={handleBlur("password")}
            error={fieldErrors.password}
            isValid={isFieldValid("password")}
          />

          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm password"
            placeholder="••••••••"
            autoComplete="new-password"
            required
            disabled={isSubmitting}
            value={values.confirmPassword}
            onChange={handleChange("confirmPassword")}
            onBlur={handleBlur("confirmPassword")}
            error={fieldErrors.confirmPassword}
            isValid={isFieldValid("confirmPassword")}
          />
        </div>

        <Checkbox
          id="acceptTerms"
          name="acceptTerms"
          disabled={isSubmitting}
          checked={values.acceptTerms}
          onChange={handleChange("acceptTerms")}
          error={fieldErrors.acceptTerms}
          label={
            <>
              I agree to the{" "}
              <span className="font-medium text-sky-600">Terms of Service</span>{" "}
              and{" "}
              <span className="font-medium text-sky-600">Privacy Policy</span>.
            </>
          }
        />

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Creating account…"
        >
          Sign up
          <ArrowRightIcon />
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-sky-600 transition-colors hover:text-blue-700 hover:underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
