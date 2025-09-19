import { createHash, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE = "henrik-party-admin";
const COOKIE_MAX_AGE = 60 * 60 * 6; // 6 Stunden

function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("ADMIN_PASSWORD ist nicht gesetzt. Bitte .env prüfen.");
  }
  return password;
}

function expectedToken(): string {
  const password = getAdminPassword();
  return createHash("sha256").update(password).digest("hex");
}

function safeEquals(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) {
    return false;
  }
  return timingSafeEqual(aBuffer, bBuffer);
}

export function verifyAdminPassword(password: string): boolean {
  return safeEquals(createHash("sha256").update(password).digest("hex"), expectedToken());
}

export function isAuthenticatedRequest(request: NextRequest): boolean {
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) {
    return false;
  }
  return safeEquals(token, expectedToken());
}

export function attachAdminSession(response: NextResponse): void {
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: expectedToken(),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export function clearAdminSession(response: NextResponse): void {
  response.cookies.set({
    name: ADMIN_COOKIE,
    value: "",
    path: "/",
    maxAge: 0,
  });
}
