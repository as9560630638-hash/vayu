import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.accessRole === "ADMIN") {
    const tasks = await prisma.task.findMany({
      include: {
        creator: { select: { name: true, designation: true } },
        assignments: {
          include: {
            assignee: { select: { id: true, name: true, regNumber: true, division: true, subTeam: true } },
          },
          orderBy: { assignee: { name: "asc" } },
        },
      },
      orderBy: { deadline: "asc" },
    });
    return NextResponse.json({ tasks });
  } else {
    const assignments = await prisma.taskAssignment.findMany({
      where: { assigneeId: session.id },
      include: {
        task: { include: { creator: { select: { name: true, designation: true } } } },
      },
      orderBy: { task: { deadline: "asc" } },
    });
    return NextResponse.json({ assignments });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { title, description, deadline, priority, assigneeIds, attachments } = body;

  if (!title?.trim()) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  if (!deadline)       return NextResponse.json({ error: "Deadline is required" }, { status: 400 });
  if (!assigneeIds?.length) return NextResponse.json({ error: "At least one assignee required" }, { status: 400 });

  const task = await prisma.task.create({
    data: {
      title: title.trim(),
      description: description?.trim() || null,
      deadline: new Date(deadline),
      priority: priority || "NORMAL",
      attachments: attachments?.length ? JSON.stringify(attachments) : null,
      creatorId: session.id,
      assignments: { create: (assigneeIds as string[]).map((id) => ({ assigneeId: id })) },
    },
    include: {
      creator: { select: { name: true, designation: true } },
      assignments: {
        include: { assignee: { select: { id: true, name: true, regNumber: true, division: true, subTeam: true } } },
      },
    },
  });

  return NextResponse.json({ task }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { assignmentId, status } = body;

  if (!assignmentId) return NextResponse.json({ error: "assignmentId required" }, { status: 400 });

  const assignment = await prisma.taskAssignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (session.accessRole !== "ADMIN" && assignment.assigneeId !== session.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.taskAssignment.update({
    where: { id: assignmentId },
    data: {
      status: status === "PENDING" ? "PENDING" : "DONE",
      completedAt: status === "DONE" ? new Date() : null,
    },
  });

  return NextResponse.json({ assignment: updated });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session || session.accessRole !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { taskId } = await req.json();
  if (!taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });
  await prisma.task.delete({ where: { id: taskId } });
  return NextResponse.json({ ok: true });
}
