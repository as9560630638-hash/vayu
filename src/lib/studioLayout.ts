import { promises as fs } from "fs";
import path from "path";
import defaultLayoutJson from "@/data/departmentsStudioLayout.json";
import type { DepartmentsStudioConfig } from "@/lib/studioTypes";

export const DEFAULT_STUDIO_CONFIG: DepartmentsStudioConfig =
  defaultLayoutJson as DepartmentsStudioConfig;

export const STUDIO_LAYOUT_FILE_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "departmentsStudioLayout.json"
);

export function cloneStudioConfig(cfg: DepartmentsStudioConfig): DepartmentsStudioConfig {
  return JSON.parse(JSON.stringify(cfg)) as DepartmentsStudioConfig;
}

export async function readDepartmentsLayoutServer(): Promise<DepartmentsStudioConfig> {
  try {
    const raw = await fs.readFile(STUDIO_LAYOUT_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DepartmentsStudioConfig>;
    return {
      version: parsed.version ?? DEFAULT_STUDIO_CONFIG.version,
      stage: { ...DEFAULT_STUDIO_CONFIG.stage, ...(parsed.stage ?? {}) },
      crew: Array.isArray(parsed.crew) && parsed.crew.length > 0 ? parsed.crew : DEFAULT_STUDIO_CONFIG.crew,
      kart: { ...DEFAULT_STUDIO_CONFIG.kart, ...(parsed.kart ?? {}) },
      dial: { ...DEFAULT_STUDIO_CONFIG.dial, ...(parsed.dial ?? {}) },
      card: { ...DEFAULT_STUDIO_CONFIG.card, ...(parsed.card ?? {}) },
      departments:
        Array.isArray(parsed.departments) && parsed.departments.length > 0
          ? parsed.departments
          : DEFAULT_STUDIO_CONFIG.departments,
    };
  } catch {
    return cloneStudioConfig(DEFAULT_STUDIO_CONFIG);
  }
}

export async function listStudioAssetsServer(): Promise<{ crew: string[]; components: string[]; uploads: string[] }> {
  const pubRoot = path.join(process.cwd(), "public", "departments");
  const readDirPngs = async (sub: string, prefix: string): Promise<string[]> => {
    try {
      const entries = await fs.readdir(path.join(pubRoot, sub), { withFileTypes: true });
      return entries
        .filter((e) => e.isFile() && /\.(png|jpe?g|webp)$/i.test(e.name))
        .map((e) => {
          const url = `${prefix}/${e.name}`;
          return e.name === "rudra_kart.png" ? `${url}?v=8` : url;
        })
        .sort();
    } catch {
      return [];
    }
  };

  const [crew, components, uploads] = await Promise.all([
    readDirPngs("crew", "/departments/crew"),
    readDirPngs("components", "/departments/components"),
    readDirPngs("uploads", "/departments/uploads"),
  ]);

  return { crew, components, uploads };
}
