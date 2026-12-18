import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";

export interface ISystemSetting {
  key: string;
  value: string;
  description: string;
  updatedByName: string;
  createdAt: Date;
  updatedAt: Date;
}

export type SystemSettingDocument = HydratedDocument<ISystemSetting>;

const systemSettingSchema = new Schema<ISystemSetting>(
  {
    key: {
      type: String,
      required: [true, "Setting key is required."],
      unique: true,
      trim: true,
      minlength: [2, "Setting key must be at least 2 characters."],
      maxlength: [60, "Setting key must be at most 60 characters."],
    },
    value: {
      type: String,
      required: [true, "Setting value is required."],
      trim: true,
      maxlength: [200, "Setting value must be at most 200 characters."],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [200, "Description must be at most 200 characters."],
    },
    updatedByName: {
      type: String,
      default: "System",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const SystemSetting: Model<ISystemSetting> =
  (mongoose.models.SystemSetting as Model<ISystemSetting> | undefined) ??
  mongoose.model<ISystemSetting>("SystemSetting", systemSettingSchema);

export default SystemSetting;
