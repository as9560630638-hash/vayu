import { NextResponse } from "next/server";
import defaultLayoutJson from "@/data/leadershipLineupLayout.json";
import type { LeadershipLineupConfig } from "@/lib/leadershipStudioTypes";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const filePath = path.join(process.cwd(), "src", "data", "leadershipLineupLayout.json");
    const raw = await fs.readFile(filePath, "utf8");
    return NextResponse.json(JSON.parse(raw) as LeadershipLineupConfig);
  } catch {
    return NextResponse.json(defaultLayoutJson as LeadershipLineupConfig);
  }
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  try {
    const payload = (await req.json()) as Partial<LeadershipLineupConfig>;
    if (!payload || !Array.isArray(payload.leaders)) {
      return NextResponse.json({ error: "Invalid layout payload: leaders[] required" }, { status: 400 });
    }
    const clean: LeadershipLineupConfig = {
      version: 1,
      eyebrow: typeof payload.eyebrow === "string" ? payload.eyebrow : "02 — FACULTY & CREW LEADS",
      heading: typeof payload.heading === "string" ? payload.heading : "LEADERSHIP",
      defaultBadge:
        typeof payload.defaultBadge === "string"
          ? payload.defaultBadge
          : `${String(payload.leaders.filter((l) => l.visible !== false).length).padStart(2, "0")} LEADERS`,
      defaultTitle: typeof payload.defaultTitle === "string" ? payload.defaultTitle : "FACULTY & CREW",
      defaultSubtitle: typeof payload.defaultSubtitle === "string" ? payload.defaultSubtitle : "FACULTY & TEAM LEADS",
      defaultSummary:
        typeof payload.defaultSummary === "string"
          ? payload.defaultSummary
          : "Hover across the lineup to isolate the faculty coordinator or any division lead.",
      defaultCtaLabel: typeof payload.defaultCtaLabel === "string" ? payload.defaultCtaLabel : "EXPLORE DEPARTMENTS",
      defaultHref: typeof payload.defaultHref === "string" ? payload.defaultHref : "/departments",
      leaders: payload.leaders.map((l, idx) => ({
        id: String(l.id || `leader_${idx + 1}`),
        code: String(l.code || String(idx + 1).padStart(2, "0")),
        badgeText: String(l.badgeText || ""),
        name: String(l.name || "Unnamed"),
        roleLine: String(l.roleLine || ""),
        summary: String(l.summary || ""),
        href: String(l.href || "/departments"),
        ctaLabel: String(l.ctaLabel || "VIEW MORE"),
        isExternal: Boolean(l.isExternal),
        image: String(l.image || ""),
        leftPct: Number.isFinite(Number(l.leftPct)) ? Number(Number(l.leftPct).toFixed(2)) : 50,
        heightPct: Number.isFinite(Number(l.heightPct)) ? Number(Number(l.heightPct).toFixed(2)) : 80,
        yPx: Number.isFinite(Number(l.yPx)) ? Math.round(Number(l.yPx)) : 0,
        zOrder: Number.isFinite(Number(l.zOrder)) ? Math.round(Number(l.zOrder)) : idx + 1,
        flipX: Boolean(l.flipX),
        rotationDeg: Number.isFinite(Number(l.rotationDeg)) ? Number(Number(l.rotationDeg).toFixed(1)) : 0,
        visible: l.visible !== false,
      })),
    };

    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const filePath = path.join(process.cwd(), "src", "data", "leadershipLineupLayout.json");
    await fs.writeFile(filePath, JSON.stringify(clean, null, 2) + "\n", "utf8");
    return NextResponse.json({ ok: true, count: clean.leaders.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save layout" },
      { status: 500 }
    );
  }
}
