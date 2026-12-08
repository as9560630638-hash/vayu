import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const stars = await prisma.starredMember.findMany({
    where: { starrerId: session.id },
    select: { memberId: true },
  });
  return NextResponse.json({ starredIds: stars.map((s) => s.memberId) });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { memberId } = await req.json();
  if (!memberId) return NextResponse.json({ error: "memberId required" }, { status: 400 });

  const existing = await prisma.starredMember.findUnique({
    where: { starrerId_memberId: { starrerId: session.id, memberId } },
  });

  if (existing) {
    await prisma.starredMember.delete({ where: { id: existing.id } });
    return NextResponse.json({ starred: false });
  } else {
    await prisma.starredMember.create({ data: { starrerId: session.id, memberId } });
    return NextResponse.json({ starred: true });
  }
}
