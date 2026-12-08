import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getRollingWindowDates,
  rankAttendanceRoster,
  toISTDateString,
} from "@/lib/attendance";

async function buildRankedRoster(referenceDate: string) {
  const windowDates = getRollingWindowDates(referenceDate, 14);
  const startDate = windowDates[0];

  const [members, records] = await Promise.all([
    prisma.user.findMany({
      where: { isWhitelisted: true },
      select: {
        id: true,
        name: true,
        email: true,
        regNumber: true,
        accessRole: true,
        designation: true,
        division: true,
        subTeam: true,
      },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        date: { gte: startDate, lte: referenceDate },
      },
      select: {
        userId: true,
        date: true,
        present: true,
        sessionType: true,
      },
    }),
  ]);

  return rankAttendanceRoster(members, records, referenceDate, 14);
}

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dateParam = req.nextUrl.searchParams.get("date");
  const targetDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : toISTDateString();

  const ranked = await buildRankedRoster(targetDate);

  // STRICT 2-TIER RBAC:
  // MEMBER sees ONLY their own attendance row, never peer attendance.
  if (session.accessRole !== "ADMIN") {
    const selfRow = ranked.find((r) => r.id === session.id) || null;
    return NextResponse.json({
      date: targetDate,
      scope: "SELF_ONLY",
      roster: selfRow ? [selfRow] : [],
    });
  }

  return NextResponse.json({
    date: targetDate,
    scope: "FULL_TEAM",
    roster: ranked,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.accessRole !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden. Only Admin/Manager access can mark attendance." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const userId = typeof body.userId === "string" ? body.userId : "";
  const present = typeof body.present === "boolean" ? body.present : null;
  const rawSessionType = typeof body.sessionType === "string" ? body.sessionType.toUpperCase() : "MEETING";
  const sessionType = ["MEETING", "WORKSHOP", "TRACK"].includes(rawSessionType)
    ? rawSessionType
    : "MEETING";
  const targetDate =
    typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
      ? body.date
      : toISTDateString();

  if (!userId || present === null) {
    return NextResponse.json(
      { error: "userId and boolean present state are required" },
      { status: 400 }
    );
  }

  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!targetUser) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  await prisma.attendanceRecord.upsert({
    where: { userId_date: { userId, date: targetDate } },
    update: {
      present,
      sessionType,
      markedById: session.id,
    },
    create: {
      userId,
      date: targetDate,
      present,
      sessionType,
      markedById: session.id,
    },
  });

  const ranked = await buildRankedRoster(targetDate);
  return NextResponse.json({
    success: true,
    date: targetDate,
    roster: ranked,
  });
}
