import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import type { PagePermissionsMap } from "@/lib/permissions";

export interface IPermissionGroup {
  name: string;
  description: string;
  permissions: PagePermissionsMap;
  createdAt: Date;
  updatedAt: Date;
}

export type PermissionGroupDocument = HydratedDocument<IPermissionGroup>;

const permissionGroupSchema = new Schema<IPermissionGroup>(
  {
    name: {
      type: String,
      required: [true, "Group name is required."],
      unique: true,
      trim: true,
      minlength: [2, "Group name must be at least 2 characters."],
      maxlength: [60, "Group name must be at most 60 characters."],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Description must be at most 200 characters."],
    },
    permissions: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const PermissionGroup: Model<IPermissionGroup> =
  (mongoose.models.PermissionGroup as Model<IPermissionGroup> | undefined) ??
  mongoose.model<IPermissionGroup>("PermissionGroup", permissionGroupSchema);

export default PermissionGroup;
