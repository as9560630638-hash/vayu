import { NextRequest, NextResponse } from "next/server";
import {
  getPortalHomePath,
  getSessionCookieOptions,
  getSessionFromRequest,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!pathname.startsWith("/portal")) {
    return NextResponse.next();
  }

  const user = await getSessionFromRequest(req);
  if (!user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
    return res;
  }

  // Strictly enforce 2-tier portal isolation:
  // /portal/admin* requires ADMIN; /portal redirects to the user's own home
  if (pathname === "/portal") {
    return NextResponse.redirect(new URL(getPortalHomePath(user.accessRole), req.url));
  }

  if (pathname.startsWith("/portal/admin") && user.accessRole !== "ADMIN") {
    return NextResponse.redirect(new URL("/portal/member", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/portal/:path*"],
};
