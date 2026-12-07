import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  setSessionCookieOnResponse,
  type SessionPayload,
  verifySessionToken,
} from "@/lib/session";
import { findPublicUserById } from "@/models/User";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

const BCRYPT_SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function getAuthenticatedUserId(): Promise<number | null> {
  const session = await getSession();
  if (!session) {
    return null;
  }
  const numericId = Number(session.userId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }
  return numericId;
}

export async function findUserById(
  userId: string
): Promise<AuthenticatedUser | null> {
  const numericId = Number(userId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  const user = await findPublicUserById(numericId);
  if (!user) {
    return null;
  }

  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

/**
 * Verifies the session cookie and loads the corresponding user from MySQL.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await getSession();
  if (!session) {
    return null;
  }
  return findUserById(session.userId);
}

/**
 * Signs a session token, attaches the HTTP-only cookie, and returns the JSON response.
 */
export async function createAuthSessionResponse(
  user: { id: number | string; name: string; email: string },
  status: number
): Promise<NextResponse> {
  const userPayload = {
    id: String(user.id),
    name: user.name,
    email: user.email,
  };

  const token = await createSessionToken({
    userId: userPayload.id,
    email: userPayload.email,
    name: userPayload.name,
  });

  const response = NextResponse.json({ user: userPayload }, { status });
  setSessionCookieOnResponse(response, token);
  return response;
}
