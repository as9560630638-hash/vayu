import defaultLayoutJson from "@/data/departmentsStudioLayout.json";
import type {
  CrewCutout,
  CrewMemberId,
  DepartmentSpecItem,
  DepartmentsStudioConfig,
} from "@/lib/studioTypes";

export type { CrewCutout, CrewMemberId, DepartmentSpecItem, DepartmentsStudioConfig };

const DEFAULT_CONFIG = defaultLayoutJson as DepartmentsStudioConfig;

export const CREW_CUTOUTS: CrewCutout[] = DEFAULT_CONFIG.crew;
export const DEPARTMENTS_SHOWCASE: DepartmentSpecItem[] = DEFAULT_CONFIG.departments;
export { DEFAULT_CONFIG as DEFAULT_DEPARTMENTS_STUDIO_CONFIG };
