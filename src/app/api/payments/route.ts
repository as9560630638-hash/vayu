import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.accessRole === "ADMIN") {
    const payments = await prisma.paymentSubmission.findMany({
      include: {
        user: { select: { name: true, email: true, regNumber: true, division: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ payments });
  }

  // MEMBER: strict self-only
  const payments = await prisma.paymentSubmission.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ payments });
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

  const amount = Number(body.amount);
  const utrNumber = typeof body.utrNumber === "string" ? body.utrNumber.trim() : "";
  const rawScreenshot = typeof body.screenshot === "string" ? body.screenshot.trim() : "";
  const screenshot = rawScreenshot.length > 0 ? rawScreenshot : null;
  const notes = typeof body.notes === "string" ? body.notes.trim() : null;

  if (!amount || !utrNumber) {
    return NextResponse.json({ error: "amount and utrNumber are required" }, { status: 400 });
  }

  const dupUtr = await prisma.paymentSubmission.findFirst({ where: { utrNumber } });
  if (dupUtr) {
    return NextResponse.json({ error: "A payment with this UTR number has already been submitted" }, { status: 409 });
  }

  if (screenshot) {
    const isValidImageData = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(screenshot);
    const isLocalUploadPath = screenshot.startsWith("/uploads/");
    if (!isValidImageData && !isLocalUploadPath) {
      return NextResponse.json({ error: "Invalid screenshot format" }, { status: 400 });
    }
    if (screenshot.length > 4_500_000) {
      return NextResponse.json({ error: "Screenshot exceeds maximum allowed size" }, { status: 400 });
    }
  }

  const payment = await prisma.paymentSubmission.create({
    data: {
      userId: session.id,
      amount,
      utrNumber,
      screenshot,
      notes,
      status: "PENDING",
    },
  });
  return NextResponse.json({ success: true, payment }, { status: 201 });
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
  const notes = typeof body.notes === "string" ? body.notes.trim() : undefined;

  if (!id || !["VERIFIED", "REJECTED"].includes(status)) {
    return NextResponse.json({ error: "id required; status must be VERIFIED or REJECTED" }, { status: 400 });
  }

  const payment = await prisma.paymentSubmission.update({
    where: { id },
    data: {
      status,
      notes: notes ?? undefined,
      verifiedById: session.id,
      verifiedAt: new Date(),
    },
    include: { user: { select: { name: true, email: true } } },
  });
  return NextResponse.json({ success: true, payment });
}
