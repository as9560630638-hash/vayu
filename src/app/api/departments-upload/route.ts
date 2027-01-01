import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form-data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file field" }, { status: 400 });
  }

  if (file.size > 12 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large (max 12 MB)" }, { status: 400 });
  }

  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");

    const origExt = path.extname(file.name).toLowerCase();
    const safeExt = [".png", ".jpg", ".jpeg", ".webp"].includes(origExt) ? origExt : ".png";
    const baseName =
      path
        .basename(file.name, origExt)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 40) || "asset";

    const outFileName = `${baseName}_${Date.now()}${safeExt}`;
    const uploadDir = path.join(process.cwd(), "public", "departments", "uploads");
    const outPath = path.join(uploadDir, outFileName);

    await fs.mkdir(uploadDir, { recursive: true });
    const bytes = new Uint8Array(await file.arrayBuffer());
    await fs.writeFile(outPath, bytes);
    return NextResponse.json({
      success: true,
      url: `/departments/uploads/${outFileName}`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to save uploaded image",
      },
      { status: 500 }
    );
  }
}
