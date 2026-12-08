import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [users, feeConfigs, payments, tickets, vehicles, applications] = await Promise.all([
    prisma.user.findMany({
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
        isWhitelisted: true,
        joinedAt: true,
        payments: { select: { amount: true, status: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.departmentFeeConfig.findMany({ orderBy: { division: "asc" } }),
    prisma.paymentSubmission.findMany({
      include: { user: { select: { name: true, email: true, regNumber: true, division: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.fundingTicket.findMany({
      include: {
        requestedBy: { select: { name: true, email: true, regNumber: true, division: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.vehicle.findMany({
      include: { parts: { orderBy: { purchasedAt: "desc" } } },
      orderBy: { code: "asc" },
    }),
    prisma.recruitmentApplication.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  // Augment each user with fee summary (never expose passwordHash)
  const usersWithSummary = users.map((u) => {
    const feeConf = feeConfigs.find((f) => f.division === u.division);
    const totalFee = feeConf?.tenureFee ?? 0;
    const paidTotal = u.payments
      .filter((p) => p.status === "VERIFIED")
      .reduce((s, p) => s + p.amount, 0);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      regNumber: u.regNumber,
      accessRole: u.accessRole,
      designation: u.designation,
      division: u.division,
      subTeam: u.subTeam,
      tenure: u.tenure,
      contractStatus: u.contractStatus,
      phone: u.phone,
      isWhitelisted: u.isWhitelisted,
      joinedAt: u.joinedAt,
      totalFee,
      paidTotal,
      remaining: Math.max(0, totalFee - paidTotal),
    };
  });

  const stats = {
    totalMembers: users.length,
    totalPendingFees: usersWithSummary.reduce((s, u) => s + u.remaining, 0),
    pendingPayments: payments.filter((p) => p.status === "PENDING").length,
    pendingTickets: tickets.filter((t) => t.status === "PENDING").length,
    newApplications: applications.filter((a) => a.status === "APPLIED").length,
    totalVehicles: vehicles.length,
  };

  return NextResponse.json({
    users: usersWithSummary,
    feeConfigs,
    payments,
    tickets,
    vehicles,
    applications,
    stats,
  });
}
