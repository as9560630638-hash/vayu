import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail, applicationStatusHtml } from "@/lib/email";

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden — ADMIN only" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";

  if (action === "updateFee") {
    const division = typeof body.division === "string" ? body.division : "";
    const tenureFee = Number(body.tenureFee);
    const upiId = typeof body.upiId === "string" ? body.upiId.trim() : undefined;

    if (!division || !tenureFee || tenureFee < 0) {
      return NextResponse.json({ error: "division and valid tenureFee required" }, { status: 400 });
    }
    const cfg = await prisma.departmentFeeConfig.update({
      where: { division },
      data: { tenureFee, ...(upiId ? { upiId } : {}) },
    });
    return NextResponse.json({ success: true, feeConfig: cfg });
  }

  if (action === "toggleWhitelist") {
    const userId = typeof body.userId === "string" ? body.userId : "";
    const isWhitelisted = Boolean(body.isWhitelisted);
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });
    const user = await prisma.user.update({
      where: { id: userId },
      data: { isWhitelisted },
      select: { id: true, name: true, email: true, isWhitelisted: true },
    });
    return NextResponse.json({ success: true, user });
  }

  if (action === "updateApplicationStatus") {
    const id = typeof body.id === "string" ? body.id : "";
    const status = typeof body.status === "string" ? body.status : "";
    if (!id || !["APPLIED", "SHORTLISTED", "SELECTED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "id and valid status required" }, { status: 400 });
    }
    const existing = await prisma.recruitmentApplication.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Application not found" }, { status: 404 });

    const { sent, log } = await sendMail({
      to: existing.email,
      subject: `Vayu Drifters — Application ${status.charAt(0) + status.slice(1).toLowerCase()}`,
      html: applicationStatusHtml(existing.fullName, status, existing.division),
    });

    const application = await prisma.recruitmentApplication.update({
      where: { id },
      data: {
        status,
        emailLog: `[${new Date().toISOString()}] Status → ${status} by ${session.name}. ${sent ? "Email sent." : log}`,
      },
    });
    return NextResponse.json({ success: true, application });
  }

  if (action === "addVehiclePart") {
    const vehicleId = typeof body.vehicleId === "string" ? body.vehicleId : "";
    const partName = typeof body.partName === "string" ? body.partName.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const quantity = Number(body.quantity) || 1;
    const cost = Number(body.cost);
    const vendor = typeof body.vendor === "string" ? body.vendor.trim() : null;

    if (!vehicleId || !partName || !category || !cost) {
      return NextResponse.json({ error: "vehicleId, partName, category, and cost required" }, { status: 400 });
    }
    const part = await prisma.vehiclePart.create({
      data: { vehicleId, partName, category, quantity, cost, vendor },
    });
    return NextResponse.json({ success: true, part });
  }

  if (action === "createMember") {
    const name        = typeof body.name        === "string" ? body.name.trim()                      : "";
    const email       = typeof body.email       === "string" ? body.email.trim().toLowerCase()       : "";
    const regNumber   = typeof body.regNumber   === "string" ? body.regNumber.trim().toUpperCase()   : "";
    const password    = typeof body.password    === "string" ? body.password                         : "";
    const division    = typeof body.division    === "string" ? body.division    : "CV";
    const subTeam     = typeof body.subTeam     === "string" ? body.subTeam     : "Mechanical Engineering";
    const designation = typeof body.designation === "string" ? body.designation : "Member";
    const accessRole  = typeof body.accessRole  === "string" ? body.accessRole  : "MEMBER";
    const tenure      = typeof body.tenure      === "string" ? body.tenure      : "2025-26";
    const phone       = typeof body.phone       === "string" && body.phone.trim() ? body.phone.trim() : null;

    if (!name || !email || !regNumber || !password) {
      return NextResponse.json({ error: "name, email, regNumber, and password are required" }, { status: 400 });
    }
    if (!["ADMIN", "MEMBER"].includes(accessRole)) {
      return NextResponse.json({ error: "accessRole must be ADMIN or MEMBER" }, { status: 400 });
    }
    if (!["Corporate", "CV", "EV"].includes(division)) {
      return NextResponse.json({ error: "division must be Corporate, CV, or EV" }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { regNumber }] },
      select: { email: true, regNumber: true },
    });
    if (existing) {
      const field = existing.email === email ? "Email" : "Registration number";
      return NextResponse.json({ error: `${field} is already registered` }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, regNumber, passwordHash, accessRole, designation, division, subTeam, tenure, phone, isWhitelisted: true },
      select: { id: true, name: true, email: true, regNumber: true, accessRole: true, designation: true, division: true, subTeam: true, tenure: true, contractStatus: true, phone: true, isWhitelisted: true, joinedAt: true },
    });
    return NextResponse.json({ success: true, user });
  }

  if (action === "updateMember") {
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

    const updateData: Record<string, unknown> = {};
    if (typeof body.name         === "string" && body.name.trim())  updateData.name         = body.name.trim();
    if (typeof body.division     === "string")                       updateData.division     = body.division;
    if (typeof body.subTeam      === "string")                       updateData.subTeam      = body.subTeam;
    if (typeof body.designation  === "string")                       updateData.designation  = body.designation;
    if (typeof body.tenure       === "string")                       updateData.tenure       = body.tenure;
    if (typeof body.contractStatus === "string")                     updateData.contractStatus = body.contractStatus;
    if (typeof body.phone        === "string")                       updateData.phone        = body.phone.trim() || null;
    if (typeof body.accessRole   === "string" && ["ADMIN", "MEMBER"].includes(body.accessRole)) {
      updateData.accessRole = body.accessRole;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No updatable fields provided" }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, name: true, email: true, regNumber: true, accessRole: true, designation: true, division: true, subTeam: true, tenure: true, contractStatus: true, phone: true, isWhitelisted: true },
    });
    return NextResponse.json({ success: true, user });
  }

  if (action === "createVehicle") {
    const code     = typeof body.code     === "string" ? body.code.trim().toUpperCase()  : "";
    const name     = typeof body.name     === "string" ? body.name.trim()                : "";
    const division = typeof body.division === "string" ? body.division                   : "CV";
    const season   = typeof body.season   === "string" ? body.season   || "2025-26"      : "2025-26";
    const status   = typeof body.status   === "string" ? body.status   || "IN_BUILD"     : "IN_BUILD";

    if (!code || !name) {
      return NextResponse.json({ error: "code and name are required" }, { status: 400 });
    }
    if (!["CV", "EV"].includes(division)) {
      return NextResponse.json({ error: "division must be CV or EV" }, { status: 400 });
    }

    const existing = await prisma.vehicle.findUnique({ where: { code } });
    if (existing) return NextResponse.json({ error: `Vehicle code ${code} already exists` }, { status: 409 });

    const vehicle = await prisma.vehicle.create({
      data: { code, name, division, season, status },
      include: { parts: true },
    });
    return NextResponse.json({ success: true, vehicle });
  }

  return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
}
