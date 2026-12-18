import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";
import {
  type PermissionOverridesMap,
  USER_ROLES,
  type UserRole,
} from "@/lib/permissions";

export { USER_ROLES, type UserRole };

export interface IUser {
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  permissionGroupIds: Types.ObjectId[];
  permissionOverrides: PermissionOverridesMap;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters."],
      maxlength: [100, "Full name must be at most 100 characters."],
    },
    email: {
      type: String,
      required: [true, "Email address is required."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email address is too long."],
    },
    passwordHash: {
      type: String,
      required: [true, "Password hash is required."],
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "staff",
      required: true,
    },
    permissionGroupIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "PermissionGroup" }],
      default: [],
    },
    permissionOverrides: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const User: Model<IUser> =
  (mongoose.models.User as Model<IUser> | undefined) ??
  mongoose.model<IUser>("User", userSchema);

export default User;
