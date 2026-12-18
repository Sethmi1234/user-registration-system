import crypto from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { getSessionSecret, isProduction } from "@/lib/env";
import {
  normalizeOverridesMap,
  normalizePermissionsMap,
  type PagePermissionsMap,
  resolveEffectivePermissions,
} from "@/lib/permissions";
import PermissionGroup from "@/models/PermissionGroup";
import Session from "@/models/Session";
import User from "@/models/User";
import { type PublicUser, toPublicUser } from "@/types/user";

export const SESSION_COOKIE_NAME = "auth_session";
export const SESSION_DURATION_SECONDS = 30;
export const SESSION_DURATION_MS = SESSION_DURATION_SECONDS * 1000;

export interface ActiveSession {
  sessionId: string;
  user: PublicUser;
  permissions: PagePermissionsMap;
  permissionGroupIds: string[];
  createdAt: Date;
  expiresAt: Date;
}

export interface CreatedSession {
  sessionId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface SerializedSessionInfo {
  id: string;
  createdAt: string;
  expiresAt: string;
  serverNow: string;
  remainingMs: number;
  durationSeconds: number;
}

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction(),
  sameSite: "lax" as const,
  path: "/",
};

/** Creates a server-side 30-second session in MongoDB and signs its JWT cookie value. */
export async function createSession(user: PublicUser): Promise<CreatedSession> {
  const sessionId = crypto.randomBytes(32).toString("hex");
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_DURATION_MS);

  await Session.create({
    sessionId,
    userId: user.id,
    role: user.role,
    createdAt,
    expiresAt,
  });

  // Use Math.ceil so JWT second precision never expires up to 999ms earlier than
  // MongoDB's exact millisecond `expiresAt` timestamp.
  const token = await new SignJWT({ sid: sessionId, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt(Math.floor(createdAt.getTime() / 1000))
    .setExpirationTime(Math.ceil(expiresAt.getTime() / 1000))
    .sign(getSessionSecret());

  return { sessionId, token, createdAt, expiresAt };
}

/** Attaches the signed HTTP-only session cookie with a fixed 30s expiration. */
export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    ...BASE_COOKIE_OPTIONS,
    expires: expiresAt,
    maxAge: SESSION_DURATION_SECONDS,
  });
}

/** Clears the HTTP-only session cookie immediately. */
export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...BASE_COOKIE_OPTIONS,
    expires: new Date(0),
    maxAge: 0,
  });
}

/** Verifies the signed JWT and returns its session/user identifiers if valid. */
export async function verifySessionToken(
  token: string,
  clockTolerance = 0
): Promise<{ sessionId: string; userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
      clockTolerance,
    });

    if (typeof payload.sid !== "string" || typeof payload.sub !== "string") {
      return null;
    }

    return { sessionId: payload.sid, userId: payload.sub };
  } catch {
    return null;
  }
}

/** Returns true if the current request carries a session cookie. */
export async function hasSessionCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  return Boolean(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

/**
 * Resolves and verifies the active session strictly on the server.
 * Always loads the user's current role, assigned groups, and overrides fresh
 * from MongoDB so privilege changes take effect immediately.
 */
export async function getCurrentSession(): Promise<ActiveSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const claims = await verifySessionToken(token);
  if (!claims) {
    return null;
  }

  await connectToDatabase();

  const sessionDoc = await Session.findOne({
    sessionId: claims.sessionId,
    userId: claims.userId,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!sessionDoc) {
    return null;
  }

  const userDoc = await User.findById(sessionDoc.userId).lean();
  if (!userDoc) {
    return null;
  }

  const groupIds = Array.isArray(userDoc.permissionGroupIds)
    ? userDoc.permissionGroupIds.map((id) => id.toString())
    : [];

  const groupDocs =
    groupIds.length > 0
      ? await PermissionGroup.find({ _id: { $in: groupIds } }).lean()
      : [];

  const groupPermissions = groupDocs.map((group) =>
    normalizePermissionsMap(group.permissions)
  );
  const overrides = normalizeOverridesMap(userDoc.permissionOverrides);
  const permissions = resolveEffectivePermissions(
    userDoc.role,
    groupPermissions,
    overrides
  );

  return {
    sessionId: sessionDoc.sessionId,
    user: toPublicUser(userDoc),
    permissions,
    permissionGroupIds: groupIds,
    createdAt: new Date(sessionDoc.createdAt),
    expiresAt: new Date(sessionDoc.expiresAt),
  };
}

/**
 * Immediately revokes the current session record in MongoDB when a valid
 * (or recently expired, properly signed) cookie is present.
 */
export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return;
  }

  try {
    // Require a valid signature before touching DB; allow clockTolerance so
    // an already-expired signed cookie still cleans up its DB record.
    const claims = await verifySessionToken(token, 86400);
    if (!claims) {
      return;
    }

    await connectToDatabase();
    await Session.deleteOne({ sessionId: claims.sessionId });
  } catch (error) {
    console.error("[session] Failed to revoke session during cleanup:", error);
  }
}

/** Serializes session timing metadata for client countdown synchronization. */
export function serializeSessionInfo(
  session: ActiveSession,
  now = new Date()
): SerializedSessionInfo {
  return {
    id: session.sessionId,
    createdAt: session.createdAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    serverNow: now.toISOString(),
    remainingMs: Math.max(0, session.expiresAt.getTime() - now.getTime()),
    durationSeconds: SESSION_DURATION_SECONDS,
  };
}
