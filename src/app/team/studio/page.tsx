import { notFound } from "next/navigation";
import defaultLayoutJson from "@/data/leadershipLineupLayout.json";
import LeadershipCanvaStudio from "@/components/LeadershipCanvaStudio";
import type { LeadershipLineupConfig } from "@/lib/leadershipStudioTypes";

export const dynamic = "force-dynamic";

export default async function LeadershipStudioPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  let initialConfig = defaultLayoutJson as LeadershipLineupConfig;
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const filePath = path.join(process.cwd(), "src", "data", "leadershipLineupLayout.json");
    const raw = await fs.readFile(filePath, "utf8");
    initialConfig = JSON.parse(raw) as LeadershipLineupConfig;
  } catch {
    // Fall back cleanly to imported default JSON
  }

  return <LeadershipCanvaStudio initialConfig={initialConfig} />;
}
