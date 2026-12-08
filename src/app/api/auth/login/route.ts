import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getPortalHomePath,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  type SessionUser,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isWhitelisted) {
    return NextResponse.json(
      { error: "Access denied. Only whitelisted team emails may sign in." },
      { status: 401 }
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const sessionUser: SessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    regNumber: user.regNumber,
    accessRole: user.accessRole === "ADMIN" ? "ADMIN" : "MEMBER",
    designation: user.designation,
    division: user.division,
  };

  const token = await createSessionToken(sessionUser);
  const redirectTo = getPortalHomePath(sessionUser.accessRole);

  const res = NextResponse.json({
    success: true,
    user: sessionUser,
    redirectTo,
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  return res;
}
