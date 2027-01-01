import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import { getSessionFromRequest } from "@/lib/auth";
import {
  cloneStudioConfig,
  DEFAULT_STUDIO_CONFIG,
  listStudioAssetsServer,
  readDepartmentsLayoutServer,
  STUDIO_LAYOUT_FILE_PATH,
} from "@/lib/studioLayout";
import type { DepartmentsStudioConfig } from "@/lib/studioTypes";

async function canWriteLayout(req: NextRequest): Promise<boolean> {
  if (process.env.NODE_ENV === "development") return true;
  const user = await getSessionFromRequest(req);
  return Boolean(user && user.accessRole === "ADMIN");
}

export async function GET() {
  const [config, assets] = await Promise.all([
    readDepartmentsLayoutServer(),
    listStudioAssetsServer(),
  ]);
  return NextResponse.json({ config, assets });
}

export async function POST(req: NextRequest) {
  if (!(await canWriteLayout(req))) {
    return NextResponse.json(
      { error: "Studio saves require localhost dev mode or ADMIN login." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const candidate =
    typeof body === "object" && body !== null && "config" in body
      ? (body as { config: Partial<DepartmentsStudioConfig> }).config
      : (body as Partial<DepartmentsStudioConfig>);

  if (!candidate || typeof candidate !== "object") {
    return NextResponse.json({ error: "Missing config object" }, { status: 400 });
  }

  const merged: DepartmentsStudioConfig = {
    version: 1,
    stage: { ...DEFAULT_STUDIO_CONFIG.stage, ...(candidate.stage ?? {}) },
    crew: Array.isArray(candidate.crew) && candidate.crew.length > 0 ? candidate.crew : DEFAULT_STUDIO_CONFIG.crew,
    kart: { ...DEFAULT_STUDIO_CONFIG.kart, ...(candidate.kart ?? {}) },
    dial: { ...DEFAULT_STUDIO_CONFIG.dial, ...(candidate.dial ?? {}) },
    card: { ...DEFAULT_STUDIO_CONFIG.card, ...(candidate.card ?? {}) },
    departments:
      Array.isArray(candidate.departments) && candidate.departments.length > 0
        ? candidate.departments
        : DEFAULT_STUDIO_CONFIG.departments,
  };

  try {
    await fs.writeFile(STUDIO_LAYOUT_FILE_PATH, JSON.stringify(merged, null, 2) + "\n", "utf8");
    return NextResponse.json({ success: true, config: merged });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Failed writing layout file (read-only FS?): ${err.message}`
            : "Failed writing layout file",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await canWriteLayout(req))) {
    return NextResponse.json(
      { error: "Studio resets require localhost dev mode or ADMIN login." },
      { status: 403 }
    );
  }
  const reset = cloneStudioConfig(DEFAULT_STUDIO_CONFIG);
  try {
    await fs.writeFile(STUDIO_LAYOUT_FILE_PATH, JSON.stringify(reset, null, 2) + "\n", "utf8");
    return NextResponse.json({ success: true, config: reset });
  } catch {
    return NextResponse.json({ success: true, config: reset, readonly: true });
  }
}
