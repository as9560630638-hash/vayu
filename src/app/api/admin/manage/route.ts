import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    const application = await prisma.recruitmentApplication.update({
      where: { id },
      data: {
        status,
        emailLog: `[${new Date().toISOString()}] Status updated to ${status} by ${session.name}`,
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

  return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
}
