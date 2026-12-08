import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export type AccessRole = "ADMIN" | "MEMBER";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  regNumber: string;
  accessRole: AccessRole;
  designation: string;
  division: string;
};

type SessionPayload = SessionUser & {
  iat: number;
  exp: number;
};

export const SESSION_COOKIE_NAME = "vd_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function getPortalHomePath(role?: string | null): string {
  return role === "ADMIN" ? "/portal/admin" : "/portal/member";
}

export function getSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

function getSigningSecret(): string {
  return process.env.AUTH_SECRET || "vayu-drifters-team-portal-secret-2026";
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(getSigningSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    ...user,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const headerB64 = toBase64Url(encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await importHmacKey();
  const sigBuffer = await globalThis.crypto.subtle.sign("HMAC", key, encoder.encode(signingInput));
  return `${signingInput}.${toBase64Url(new Uint8Array(sigBuffer))}`;
}

export async function verifySessionToken(token?: string | null): Promise<SessionUser | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const sigBytes = fromBase64Url(sigB64);
  const payloadBytes = fromBase64Url(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  try {
    const key = await importHmacKey();
    const valid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes as unknown as BufferSource,
      encoder.encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) return null;

    const data = JSON.parse(decoder.decode(payloadBytes)) as Partial<SessionPayload>;
    if (!data.id || !data.email || !data.accessRole || !data.exp) return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;

    return {
      id: data.id,
      name: data.name || data.email,
      email: data.email,
      regNumber: data.regNumber || "",
      accessRole: data.accessRole === "ADMIN" ? "ADMIN" : "MEMBER",
      designation: data.designation || "Member",
      division: data.division || "CV",
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getSessionFromRequest(req: NextRequest): Promise<SessionUser | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
