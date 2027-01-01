export interface LeaderLineupItem {
  id: string;
  code: string;
  badgeText: string;
  name: string;
  roleLine: string;
  summary: string;
  href: string;
  ctaLabel: string;
  isExternal?: boolean;
  image: string;
  leftPct: number;
  heightPct: number;
  yPx: number;
  zOrder: number;
  flipX?: boolean;
  rotationDeg?: number;
  visible?: boolean;
}

export interface LeadershipLineupConfig {
  version: number;
  eyebrow: string;
  heading: string;
  defaultBadge: string;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultSummary: string;
  defaultCtaLabel: string;
  defaultHref: string;
  leaders: LeaderLineupItem[];
}

export const LEADERSHIP_CREW_ASSETS = [
  "/departments/crew/faculty_pushpdant.png?v=2",
  "/departments/crew/member_anushka.png",
  "/departments/crew/member_01.png",
  "/departments/crew/member_06.png",
  "/departments/crew/member_05.png",
  "/departments/crew/member_02.png",
  "/departments/crew/member_03.png",
];
