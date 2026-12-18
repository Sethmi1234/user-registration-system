import { z } from "zod";
import {
  ASSIGNABLE_ROLES,
  PERMISSION_ACTIONS,
  SYSTEM_PAGES,
} from "../permissions";

const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

export function isValidObjectId(value: string): boolean {
  return OBJECT_ID_REGEX.test(value);
}

const pageCrudSchema = z.object({
  view: z.boolean(),
  create: z.boolean(),
  edit: z.boolean(),
  delete: z.boolean(),
});

export const pagePermissionsSchema = z.object({
  dashboard: pageCrudSchema,
  users: pageCrudSchema,
  reports: pageCrudSchema,
  settings: pageCrudSchema,
  permissions: pageCrudSchema,
});

const pageOverrideSchema = z.object({
  view: z.boolean().optional(),
  create: z.boolean().optional(),
  edit: z.boolean().optional(),
  delete: z.boolean().optional(),
});

export const permissionOverridesSchema = z
  .object({
    dashboard: pageOverrideSchema.optional(),
    users: pageOverrideSchema.optional(),
    reports: pageOverrideSchema.optional(),
    settings: pageOverrideSchema.optional(),
    permissions: pageOverrideSchema.optional(),
  })
  .default({});

export const updateUserPrivilegesSchema = z.object({
  role: z.enum(ASSIGNABLE_ROLES, {
    error: "Please choose a valid role (Admin, Manager, or Staff).",
  }),
  permissionGroupIds: z
    .array(z.string().regex(OBJECT_ID_REGEX, "Invalid permission group ID."))
    .max(50)
    .default([]),
  permissionOverrides: permissionOverridesSchema,
});

export const permissionGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(2, "Group name must be at least 2 characters.")
        .max(60, "Group name must be at most 60 characters.")
    ),
  description: z
    .string()
    .trim()
    .max(200, "Description must be at most 200 characters.")
    .default(""),
  permissions: pagePermissionsSchema,
});

export const createManagedUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(2, "Full name must be at least 2 characters.")
        .max(100, "Full name must be at most 100 characters.")
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email address is required.")
    .max(254, "Email address is too long.")
    .pipe(z.email("Please enter a valid email address.")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be at most 72 characters.")
    .refine((v) => /[A-Z]/.test(v), "Include at least one uppercase letter.")
    .refine((v) => /[a-z]/.test(v), "Include at least one lowercase letter.")
    .refine((v) => /[0-9]/.test(v), "Include at least one number.")
    .refine(
      (v) => /[^A-Za-z0-9]/.test(v),
      "Include at least one special character."
    ),
});

// Strict schema: only fullName can be edited from the Users page so non-admins
// with users:edit cannot escalate role or privileges.
export const updateManagedUserSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .transform((value) => value.replace(/\s+/g, " "))
      .pipe(
        z
          .string()
          .min(2, "Full name must be at least 2 characters.")
          .max(100, "Full name must be at most 100 characters.")
      ),
  })
  .strict();

export const reportSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(120, "Title must be at most 120 characters."),
  summary: z
    .string()
    .trim()
    .min(2, "Summary must be at least 2 characters.")
    .max(500, "Summary must be at most 500 characters."),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export const updateReportSchema = reportSchema.partial().refine(
  (data) =>
    data.title !== undefined ||
    data.summary !== undefined ||
    data.status !== undefined,
  { message: "Provide at least one field to update." }
);

export const settingSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, "Setting key must be at least 2 characters.")
    .max(60, "Setting key must be at most 60 characters.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Key may only contain letters, numbers, dots, underscores, and hyphens."
    ),
  value: z
    .string()
    .trim()
    .min(1, "Setting value is required.")
    .max(200, "Setting value must be at most 200 characters."),
  description: z
    .string()
    .trim()
    .max(200, "Description must be at most 200 characters.")
    .default(""),
});

export const updateSettingSchema = z
  .object({
    value: z
      .string()
      .trim()
      .min(1, "Setting value is required.")
      .max(200, "Setting value must be at most 200 characters.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(200, "Description must be at most 200 characters.")
      .optional(),
  })
  .refine((data) => data.value !== undefined || data.description !== undefined, {
    message: "Provide value or description to update.",
  });

export { PERMISSION_ACTIONS, SYSTEM_PAGES };
