import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";

export const REPORT_STATUSES = ["draft", "published", "archived"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export interface IReport {
  title: string;
  summary: string;
  status: ReportStatus;
  createdBy: Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ReportDocument = HydratedDocument<IReport>;

const reportSchema = new Schema<IReport>(
  {
    title: {
      type: String,
      required: [true, "Report title is required."],
      trim: true,
      minlength: [2, "Report title must be at least 2 characters."],
      maxlength: [120, "Report title must be at most 120 characters."],
    },
    summary: {
      type: String,
      required: [true, "Report summary is required."],
      trim: true,
      minlength: [2, "Report summary must be at least 2 characters."],
      maxlength: [500, "Report summary must be at most 500 characters."],
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: "draft",
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Report: Model<IReport> =
  (mongoose.models.Report as Model<IReport> | undefined) ??
  mongoose.model<IReport>("Report", reportSchema);

export default Report;
