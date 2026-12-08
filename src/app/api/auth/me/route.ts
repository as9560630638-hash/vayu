import { NextResponse } from "next/server";
import { getPortalHomePath, getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ authenticated: false, error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    user,
    redirectTo: getPortalHomePath(user.accessRole),
  });
}
