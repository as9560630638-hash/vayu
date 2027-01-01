import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getRollingWindowDates,
  rankAttendanceRoster,
  toISTDateString,
} from "@/lib/attendance";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // STRICT SELF-ONLY ISOLATION:
  // Queries ONLY the logged-in user's own profile, fee division config, payments, attendance, and tickets.
  const [user, feeConfigs, payments, tickets, selfAttendanceLogs] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        regNumber: true,
        accessRole: true,
        designation: true,
        division: true,
        subTeam: true,
        tenure: true,
        contractStatus: true,
        phone: true,
        joinedAt: true,
      },
    }),
    prisma.departmentFeeConfig.findMany(),
    prisma.paymentSubmission.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.fundingTicket.findMany({
      where: { requestedById: session.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        userId: session.id,
        date: {
          gte: getRollingWindowDates(toISTDateString(), 14)[0],
          lte: toISTDateString(),
        },
      },
      select: { userId: true, date: true, present: true, sessionType: true },
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const divFee = feeConfigs.find((f) => f.division === user.division) || {
    division: user.division,
    tenureFee: user.division === "Corporate" ? 3000 : 15000,
    description: "",
    upiId: "vayudrifters@sbi",
    qrLabel: "Vayu Drifters Official Team Fund",
  };

  const paidTotal = payments
    .filter((p) => p.status === "VERIFIED")
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingReviewTotal = payments
    .filter((p) => p.status === "PENDING")
    .reduce((sum, p) => sum + p.amount, 0);
  const remainingFee = Math.max(0, divFee.tenureFee - paidTotal);

  const today = toISTDateString();
  const selfAttendanceRanked = rankAttendanceRoster([user], selfAttendanceLogs, today, 14);
  const selfAttendance = selfAttendanceRanked[0] || null;

  return NextResponse.json({
    profile: user,
    finance: {
      division: user.division,
      tenureFee: divFee.tenureFee,
      paidTotal,
      pendingReviewTotal,
      remainingFee,
      upiId: divFee.upiId,
      qrLabel: divFee.qrLabel,
      payments,
    },
    attendance: selfAttendance,
    tickets,
  });
}
