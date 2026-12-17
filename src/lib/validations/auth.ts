import { z } from "zod";

/**
 * Single source of truth for password requirements.
 * Used by the Zod schema for server and client registration validation.
 */
export const PASSWORD_RULES = [
  {
    id: "length",
    label: "At least 8 characters",
    message: "Password must be at least 8 characters.",
    test: (value: string) => value.length >= 8,
  },
  {
    id: "uppercase",
    label: "One uppercase letter",
    message: "Password must include at least one uppercase letter.",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    id: "lowercase",
    label: "One lowercase letter",
    message: "Password must include at least one lowercase letter.",
    test: (value: string) => /[a-z]/.test(value),
  },
  {
    id: "number",
    label: "One number",
    message: "Password must include at least one number.",
    test: (value: string) => /[0-9]/.test(value),
  },
  {
    id: "special",
    label: "One special character",
    message: "Password must include at least one special character.",
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
] as const;

/** bcrypt only uses the first 72 bytes of a password. */
const PASSWORD_MAX_LENGTH = 72;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email address is required.")
  .max(254, "Email address is too long.")
  .pipe(z.email("Please enter a valid email address."));

const passwordSchema = z
  .string()
  .min(1, "Password is required.")
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`
  )
  .superRefine((value, ctx) => {
    if (value.length === 0) return;
    const failedRule = PASSWORD_RULES.find((rule) => !rule.test(value));
    if (failedRule) {
      ctx.addIssue({ code: "custom", message: failedRule.message });
    }
  });

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .transform((value) => value.replace(/\s+/g, " "))
      .pipe(
        z
          .string()
          .min(1, "Full name is required.")
          .min(2, "Full name must be at least 2 characters.")
          .max(100, "Full name must be at most 100 characters.")
      ),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password."),
    acceptTerms: z
      .boolean({ error: "You must accept the Terms of Service to continue." })
      .refine((value) => value, {
        message: "You must accept the Terms of Service to continue.",
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(PASSWORD_MAX_LENGTH, "Password is too long."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterFieldName = keyof RegisterInput;
export type RegisterFieldErrors = Partial<Record<RegisterFieldName, string>>;

export type LoginInput = z.infer<typeof loginSchema>;
export type LoginFieldName = keyof LoginInput;
export type LoginFieldErrors = Partial<Record<LoginFieldName, string>>;

const REGISTER_FIELDS: readonly RegisterFieldName[] = [
  "fullName",
  "email",
  "password",
  "confirmPassword",
  "acceptTerms",
];

const LOGIN_FIELDS: readonly LoginFieldName[] = ["email", "password"];

function extractFieldErrors<T extends string>(
  error: z.ZodError,
  allowedFields: readonly T[]
): Partial<Record<T, string>> {
  const fieldErrors: Partial<Record<T, string>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      typeof field === "string" &&
      allowedFields.includes(field as T) &&
      !fieldErrors[field as T]
    ) {
      fieldErrors[field as T] = issue.message;
    }
  }

  return fieldErrors;
}

/** Converts register Zod issues into a `{ field: firstErrorMessage }` map. */
export function extractRegisterFieldErrors(
  error: z.ZodError
): RegisterFieldErrors {
  return extractFieldErrors(error, REGISTER_FIELDS);
}

/** Converts login Zod issues into a `{ field: firstErrorMessage }` map. */
export function extractLoginFieldErrors(error: z.ZodError): LoginFieldErrors {
  return extractFieldErrors(error, LOGIN_FIELDS);
}
