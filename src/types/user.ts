import type { UserRole } from "@/models/User";

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

interface SerializableUser {
  _id: { toString(): string };
  fullName: string;
  email: string;
  role: UserRole;
}

/** Maps a Mongoose user document or lean record to a safe public DTO. */
export function toPublicUser(user: SerializableUser): PublicUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  };
}
