import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail, applicationConfirmationHtml } from "@/lib/email";

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const regNumber = typeof body.regNumber === "string" ? body.regNumber.trim().toUpperCase() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const yearOfStudy = typeof body.yearOfStudy === "string" ? body.yearOfStudy.trim() : "";
  const division = typeof body.division === "string" ? body.division.trim() : "CV";
  const subTeam = typeof body.subTeam === "string" ? body.subTeam.trim() : "Mechanical Engineering";
  const motivation = typeof body.motivation === "string" ? body.motivation.trim() : "";

  if (!fullName || !regNumber || !email || !phone || !motivation) {
    return NextResponse.json({ error: "All required application fields must be filled" }, { status: 400 });
  }

  const { sent, log } = await sendMail({
    to: email,
    subject: "Vayu Drifters — Application Received",
    html: applicationConfirmationHtml(fullName, division, subTeam),
  });

  const application = await prisma.recruitmentApplication.create({
    data: {
      fullName,
      regNumber,
      email,
      phone,
      yearOfStudy: yearOfStudy || "2nd Year",
      division,
      subTeam,
      motivation,
      status: "APPLIED",
      emailLog: sent ? log : `${log} (SMTP not configured — no email sent)`,
    },
  });

  return NextResponse.json({ success: true, application }, { status: 201 });
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const applications = await prisma.recruitmentApplication.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ applications });
}
