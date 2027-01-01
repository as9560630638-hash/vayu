import { NextRequest, NextResponse } from "next/server";
import {
  cloneStudioConfig,
  DEFAULT_STUDIO_CONFIG,
  listStudioAssetsServer,
  readDepartmentsLayoutServer,
  STUDIO_LAYOUT_FILE_PATH,
} from "@/lib/studioLayout";
import type { DepartmentsStudioConfig } from "@/lib/studioTypes";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const [config, assets] = await Promise.all([
    readDepartmentsLayoutServer(),
    listStudioAssetsServer(),
  ]);
  return NextResponse.json({ config, assets });
}

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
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
    const fs = await import("node:fs/promises");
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

export async function DELETE() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const reset = cloneStudioConfig(DEFAULT_STUDIO_CONFIG);
  try {
    const fs = await import("node:fs/promises");
    await fs.writeFile(STUDIO_LAYOUT_FILE_PATH, JSON.stringify(reset, null, 2) + "\n", "utf8");
    return NextResponse.json({ success: true, config: reset });
  } catch {
    return NextResponse.json({ success: true, config: reset, readonly: true });
  }
}
