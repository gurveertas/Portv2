import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "portfolio-admin";
const sessionSeconds = 8 * 60 * 60;

function accessKey() {
  const key = process.env.ADMIN_ACCESS_KEY;
  return key && /^[A-Za-z0-9_-]{43,128}$/.test(key) ? key : undefined;
}

export function adminConfigurationIssue() {
  if (!process.env.DATABASE_URL) return "Set DATABASE_URL in .env and restart the server.";
  if (!process.env.ADMIN_ACCESS_KEY) return "Set ADMIN_ACCESS_KEY in .env and restart the server.";
  if (!accessKey()) return "ADMIN_ACCESS_KEY has an invalid format. Generate a new key using the command in the README, update .env, and restart the server.";
}

function sameValue(first: string, second: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(first), digest(second));
}

function sign(expiration: string, key: string) {
  return createHmac("sha256", key).update(`portfolio-admin:v1:${expiration}`).digest("base64url");
}

export async function beginSession(candidate: string) {
  const key = accessKey();
  if (!process.env.DATABASE_URL || !key || candidate.length > 128 || !sameValue(candidate, key)) return false;

  const expiration = String(Math.floor(Date.now() / 1000) + sessionSeconds);
  (await cookies()).set(cookieName, `${expiration}.${sign(expiration, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: sessionSeconds,
  });
  return true;
}

export async function isAdmin() {
  const key = accessKey();
  const token = (await cookies()).get(cookieName)?.value;
  if (!process.env.DATABASE_URL || !key || !token || token.length > 60) return false;

  const [expiration, signature, extra] = token.split(".");
  return !extra && Boolean(signature) && /^\d{10,12}$/.test(expiration) &&
    Number(expiration) > Math.floor(Date.now() / 1000) &&
    sameValue(signature, sign(expiration, key));
}

export async function endSession() {
  (await cookies()).set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 0,
  });
}
