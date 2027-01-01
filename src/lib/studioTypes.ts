export type CrewMemberId =
  | "member_01"
  | "member_02"
  | "member_03"
  | "member_05"
  | "member_06"
  | "member_anushka"
  | "member_abdur"
  | string;

export interface StageConfig {
  headerEyebrow: string;
  headerSubtitle: string;
  headerTitle: string;
  footerOverviewLeft: string;
  footerOverviewRight: string;
  stageHeightVh: number;
  overviewLeftWeight: number;
  overviewRightWeight: number;
  focusLeftWeight: number;
  focusDialWeight: number;
  focusCardWeight: number;
}

export interface CrewCutout {
  id: CrewMemberId;
  image: string;
  roleTag: string;
  isCaptain?: boolean;
  overviewLeftPct: number;
  overviewBottomPct: number;
  baseScale: number;
  zIndex: number;
  flipX?: boolean;
  rotationDeg?: number;
  visible?: boolean;
  locked?: boolean;
  focusLeftPct: number;
  focusBottomPct: number;
  focusScale: number;
}

export interface KartTransformConfig {
  image: string;
  visible: boolean;
  locked: boolean;
  overviewLeftPct: number;
  overviewBottomPct: number;
  overviewWidthPct: number;
  overviewMaxWidthPx: number;
  overviewScale: number;
  overviewRotationDeg: number;
  overviewFlipX: boolean;
  overviewZIndex: number;
  focusLeftPct: number;
  focusBottomPct: number;
  focusWidthPct: number;
  focusMaxWidthPx: number;
  focusScale: number;
  focusRotationDeg: number;
  focusFlipX: boolean;
  focusZIndex: number;
}

export interface DialConfig {
  overviewOffsetX: number;
  overviewOffsetY: number;
  overviewScale: number;
  overviewOuterR: number;
  overviewInnerR: number;
  overviewHubR: number;
  overviewLabelRx: number;
  overviewLabelRy: number;
  overviewStartDeg: number;
  overviewSweepDeg: number;
  overviewLabelPx: number;
  focusOffsetX: number;
  focusOffsetY: number;
  focusScale: number;
  focusOuterR: number;
  focusInnerR: number;
  focusHubR: number;
  focusLabelR: number;
  focusLabelPx: number;
}

export interface CardConfig {
  offsetX: number;
  offsetY: number;
  scale: number;
  maxWidthPx: number;
  partHeightPx: number;
  partScale: number;
  glowOpacity: number;
  glassOpacity: number;
}

export interface DepartmentSpecItem {
  code: string;
  slug: string;
  name: string;
  dialLabel: string;
  category: "Technical" | "Corporate";
  hodMemberId: CrewMemberId;
  hodName: string;
  hodLabel: string;
  rpm: number;
  componentImage: string;
  componentTitle: string;
  description: string;
  highlights: { label: string; value: string }[];
  applySubTeam: string;
  hasSpecsDeepLink?: boolean;
}

export interface DepartmentsStudioConfig {
  version: number;
  stage: StageConfig;
  crew: CrewCutout[];
  kart: KartTransformConfig;
  dial: DialConfig;
  card: CardConfig;
  departments: DepartmentSpecItem[];
}

export const CREW_GALLERY_ASSETS = [
  "/departments/crew/member_01.png",
  "/departments/crew/member_02.png",
  "/departments/crew/member_03.png",
  "/departments/crew/member_05.png",
  "/departments/crew/member_06.png",
  "/departments/crew/member_anushka.png",
  "/departments/crew/member_abdur_placeholder.png",
];

export const HARDWARE_GALLERY_ASSETS = [
  "/departments/components/rudra_kart.png?v=8",
  "/departments/components/front_nose_fairing.png",
  "/departments/components/cad_axial_explode.png",
  "/departments/components/powertrain_engine.png",
  "/departments/components/chassis_rollcage.png",
  "/departments/components/fabrication_tig_node.png",
  "/departments/components/brakes_180mm.png",
  "/departments/components/electronics_module.png",
  "/departments/components/electronics_rear_unit.png",
  "/departments/components/cockpit_steering_pedals.png",
  "/departments/components/livery_front_fairing.png",
  "/departments/components/rear_bumper_livery.png",
];
