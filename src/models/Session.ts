import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from "mongoose";
import { USER_ROLES, type UserRole } from "./User";

export interface ISession {
  sessionId: string;
  userId: Types.ObjectId;
  role: UserRole;
  createdAt: Date;
  expiresAt: Date;
}

export type SessionDocument = HydratedDocument<ISession>;

const sessionSchema = new Schema<ISession>(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    createdAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    versionKey: false,
  }
);

// MongoDB TTL background sweep runs roughly every 60s and is only for cleanup.
// Exact 30-second expiration is enforced synchronously via `expiresAt > now`
// and the signed JWT `exp` claim on every request.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session: Model<ISession> =
  (mongoose.models.Session as Model<ISession> | undefined) ??
  mongoose.model<ISession>("Session", sessionSchema);

export default Session;
