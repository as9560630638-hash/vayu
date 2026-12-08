import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.accessRole === "ADMIN") {
    const tickets = await prisma.fundingTicket.findMany({
      include: {
        requestedBy: { select: { name: true, email: true, regNumber: true, division: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ tickets });
  }

  // MEMBER: strict self-only
  const tickets = await prisma.fundingTicket.findMany({
    where: { requestedById: session.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const whatNeeded = typeof body.whatNeeded === "string" ? body.whatNeeded.trim() : "";
  const whyNeeded = typeof body.whyNeeded === "string" ? body.whyNeeded.trim() : "";
  const division = typeof body.division === "string" ? body.division.trim() : "";
  const amount = Number(body.amount);
  const vehicleId = typeof body.vehicleId === "string" ? body.vehicleId.trim() : null;

  if (!title || !whatNeeded || !whyNeeded || !division || !amount) {
    return NextResponse.json(
      { error: "title, whatNeeded, whyNeeded, division, and amount are required" },
      { status: 400 }
    );
  }

  const ticket = await prisma.fundingTicket.create({
    data: {
      title,
      whatNeeded,
      whyNeeded,
      division,
      amount,
      vehicleId,
      requestedById: session.id,
      status: "PENDING",
    },
  });
  return NextResponse.json({ success: true, ticket }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden — ADMIN only" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? body.status : "";

  if (!id || !["PENDING", "APPROVED", "REJECTED", "DISBURSED"].includes(status)) {
    return NextResponse.json({ error: "id required; status must be PENDING | APPROVED | REJECTED | DISBURSED" }, { status: 400 });
  }

  const ticket = await prisma.fundingTicket.update({
    where: { id },
    data: { status, reviewedById: session.id },
    include: { requestedBy: { select: { name: true } } },
  });
  return NextResponse.json({ success: true, ticket });
}
