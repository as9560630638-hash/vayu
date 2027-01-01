"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import defaultLayoutJson from "@/data/departmentsStudioLayout.json";
import type { DepartmentsStudioConfig } from "@/lib/studioTypes";

type LeaderItem = {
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
  zIndex: number;
};

const FACULTY_LEADERS: LeaderItem[] = [
  {
    id: "faculty_pushpdant",
    code: "F1",
    badgeText: "FACULTY · 01",
    name: "Dr. Pushpdant Jain",
    roleLine: "FACULTY ADVISOR",
    summary:
      "Faculty Advisor mentoring Team VayuDrifters at VIT Bhopal University on vehicle engineering standards, scrutineering & competition readiness.",
    href: "https://www.linkedin.com/in/dr-pushpdant-jain-02241711/",
    ctaLabel: "LINKEDIN PROFILE",
    isExternal: true,
    image: "/departments/crew/faculty_pushpdant.png?v=2",
    zIndex: 8,
  },
];

const EXTRA_CONFIRMED_LEADERS: LeaderItem[] = [
  {
    id: "member_03",
    code: "07",
    badgeText: "ACTIVE · GM (EV)",
    name: "Khanak Lohana",
    roleLine: "GENERAL MANAGER (EV)",
    summary:
      "Oversees Electric Vehicle (EV) team execution, coordination across component sourcing, and dual-platform season readiness for IKR 2027.",
    href: "/departments",
    ctaLabel: "EXPLORE DEPARTMENTS",
    isExternal: false,
    image: "/departments/crew/member_03.png",
    zIndex: 11,
  },
];

function buildCrewLeadersFromStudioConfig(cfg: DepartmentsStudioConfig): LeaderItem[] {
  const deptByMember = new Map(cfg.departments.map((d) => [d.hodMemberId, d]));

  const summaryMap: Record<string, string> = {
    corporate:
      "Leads Combustion Vehicle (CV) race operations and Corporate division sponsor/vendor partnerships, budgeting & vayudrifters.in.",
    "cad-cae":
      "Photo pending · Leads SolidWorks & 3DEXPERIENCE full-vehicle CAD assemblies and ANSYS Workbench structural/thermal FEA.",
    powertrain:
      "Leads Electric Vehicle (EV) vice-captaincy and Powertrain division — 163.2 cc (~15 PS) CV drive, 420 chain, 25 mm live axle & EV integration.",
    "vehicle-dynamics":
      "Primary university & sponsor SPOC leading EV captaincy and Vehicle Dynamics — VI-grade simulation, Ackermann steering & dry slick grip.",
    manufacturing:
      "Leads CV vice-captaincy and Manufacturing — 20×40×1.5 mm mild steel MIG spaceframe, 3D-printed jigs & AIR 2 Cost execution.",
    brakes:
      "Leads CV general management and Brakes division — single rear 180 mm hydraulic disc, 2-piston caliper & ANSYS thermal/structural validation.",
  };

  return cfg.crew
    .filter((m) => m.visible !== false)
    .map((member, idx) => {
      const dept = deptByMember.get(member.id);
      const code = dept?.code ?? String(idx + 1).padStart(2, "0");
      const name = dept?.hodName ?? member.roleTag.split("·")[0]?.trim() ?? `Lead ${code}`;
      const deptName = dept?.name ?? "Division";
      const upperRole = member.roleTag
        .replace(new RegExp(`^${name}\\s*·\\s*`, "i"), "")
        .toUpperCase();

      return {
        id: member.id,
        code,
        badgeText: `ACTIVE · ${code}`,
        name,
        roleLine: upperRole || `${deptName.toUpperCase()} HOD`,
        summary:
          (dept && summaryMap[dept.slug]) ||
          dept?.componentTitle ||
          "Core engineering division leadership.",
        href: `/departments?dept=${encodeURIComponent(dept?.slug ?? "corporate")}`,
        ctaLabel: `VIEW ${deptName.toUpperCase()}`,
        isExternal: false,
        image: member.image,
        zIndex: member.zIndex ?? idx + 1,
      };
    });
}

const DEFAULT_CONFIG = defaultLayoutJson as DepartmentsStudioConfig;
const CREW_BY_ID = new Map(buildCrewLeadersFromStudioConfig(DEFAULT_CONFIG).map((item) => [item.id, item]));
const ORDERED_LEADERS = [
  FACULTY_LEADERS[0],
  CREW_BY_ID.get("member_anushka"),
  CREW_BY_ID.get("member_abdur"),
  CREW_BY_ID.get("member_01"),
  CREW_BY_ID.get("member_06"),
  CREW_BY_ID.get("member_05"),
  CREW_BY_ID.get("member_02"),
  EXTRA_CONFIRMED_LEADERS[0],
].filter((item): item is LeaderItem => Boolean(item));
const LEADERS: LeaderItem[] = ORDERED_LEADERS;

// Deterministic natural height/depth/spacing offsets matching actual studio
// crew IDs so Captains (member_01 & member_06) stay centered cleanly and
// stature varies realistically across the lineup.
const NATURAL_STAGGER: Record<
  string,
  { heightPct: number; xNudgePct: number; yPx: number; zOrder: number }
> = {
  faculty_pushpdant: { heightPct: 79.0, xNudgePct: -0.9, yPx: 4,  zOrder: 8  },
  member_anushka:    { heightPct: 75.5, xNudgePct: 0.4,  yPx: 1,  zOrder: 12 },
  member_abdur:      { heightPct: 78.5, xNudgePct: -0.3, yPx: 5,  zOrder: 11 },
  member_01:         { heightPct: 86.5, xNudgePct: 0.2,  yPx: 0,  zOrder: 16 },
  member_06:         { heightPct: 84.5, xNudgePct: -0.2, yPx: 2,  zOrder: 15 },
  member_05:         { heightPct: 81.5, xNudgePct: 0.4,  yPx: 3,  zOrder: 13 },
  member_02:         { heightPct: 77.5, xNudgePct: -0.4, yPx: -1, zOrder: 10 },
  member_03:         { heightPct: 74.0, xNudgePct: 0.6,  yPx: -2, zOrder: 9  },
};

type LeadershipLineupSectionProps = {
  eyebrow?: string;
  sectionId?: string;
};

export default function LeadershipLineupSection({
  eyebrow = "02 — FACULTY & CREW LEADS",
  sectionId = "leadership",
}: LeadershipLineupSectionProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeLeader = hoveredIdx !== null ? LEADERS[hoveredIdx] : null;
  const hasAnyHover = hoveredIdx !== null;

  // Tight shoulder-to-shoulder spread across all active leaders
  const count = LEADERS.length;
  const startPct = count >= 8 ? 10.5 : 12;
  const endPct = count >= 8 ? 89.5 : 88;
  const stepPct = count > 1 ? (endPct - startPct) / (count - 1) : 0;

  return (
    <section
      id={sectionId}
      className="pt-12 md:pt-16 pb-0 px-4 md:pl-22 md:pr-10"
      style={{
        background: "var(--bg)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <div className="vd-container">
        <div className="grid grid-cols-1 lg:grid-cols-[34%_66%] items-end gap-6 lg:gap-4">
          {/* ── LEFT COLUMN: TITLE + LIVE HOVER REVEAL DOSSIER ─────────── */}
          <div className="flex flex-col justify-between pb-10 lg:pb-12 pt-2 min-h-[320px] lg:min-h-[460px]">
            <div>
              <div className="vd-eyebrow">{eyebrow}</div>
              <h2
                className="vd-heading mt-2.5"
                style={{ fontSize: "clamp(1.75rem, 2.75vw, 2.45rem)" }}
              >
                LEADERSHIP
              </h2>
            </div>

            <div
              className="pt-6 mt-8"
              style={{ borderTop: "1px solid rgba(10,10,10,0.08)" }}
            >
              {activeLeader ? (
                <div
                  key={activeLeader.id}
                  style={{ animation: "vdFadeSlideUp 220ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                >
                  <div
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-tech text-[9.5px] font-bold uppercase tracking-[0.16em]"
                    style={{
                      background: "#FF4F00",
                      color: "#ffffff",
                      boxShadow: "0 4px 12px rgba(255,79,0,0.28)",
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: "rgba(255,255,255,0.88)" }}
                    />
                    {activeLeader.badgeText}
                  </div>

                  <h3
                    className="font-display font-black uppercase tracking-tight leading-[0.98] mt-3.5"
                    style={{
                      fontSize: "clamp(1.45rem, 2.15vw, 1.95rem)",
                      color: "#0a0a0a",
                    }}
                  >
                    {activeLeader.name}
                  </h3>

                  <div
                    className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.13em] mt-1.5"
                    style={{ color: "#FF4F00" }}
                  >
                    {activeLeader.roleLine}
                  </div>

                  <p
                    className="text-[13px] sm:text-[13.5px] leading-relaxed mt-3 max-w-xs"
                    style={{ color: "#3f3f46" }}
                  >
                    {activeLeader.summary}
                  </p>

                  {activeLeader.isExternal ? (
                    <a
                      href={activeLeader.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 mt-4 font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.15em] transition-colors hover:text-[#FF4F00]"
                      style={{ color: "#0a0a0a" }}
                    >
                      {activeLeader.ctaLabel}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <Link
                      href={activeLeader.href}
                      className="inline-flex items-center gap-1.5 mt-4 font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.15em] transition-colors hover:text-[#FF4F00]"
                      style={{ color: "#0a0a0a" }}
                    >
                      {activeLeader.ctaLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              ) : (
                <div>
                  <div
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-tech text-[9.5px] font-bold uppercase tracking-[0.16em]"
                    style={{
                      background: "rgba(10,10,10,0.06)",
                      color: "#3f3f46",
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: "#FF4F00" }}
                    />
                    {String(LEADERS.length).padStart(2, "0")} LEADERS
                  </div>

                  <h3
                    className="font-display font-black uppercase tracking-tight leading-[0.98] mt-3.5"
                    style={{
                      fontSize: "clamp(1.4rem, 2.05vw, 1.85rem)",
                      color: "#0a0a0a",
                    }}
                  >
                    FACULTY &amp; CREW
                  </h3>

                  <div
                    className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.13em] mt-1.5"
                    style={{ color: "#FF4F00" }}
                  >
                    01 ADVISOR · 07 TEAM LEADS
                  </div>

                  <p
                    className="text-[13px] sm:text-[13.5px] leading-relaxed mt-3 max-w-xs"
                    style={{ color: "#52525b" }}
                  >
                    Hover across the lineup to isolate the faculty coordinator or any division lead.
                  </p>

                  <Link
                    href="/departments"
                    className="inline-flex items-center gap-1.5 mt-4 font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.15em] transition-colors hover:text-[#FF4F00]"
                    style={{ color: "#0a0a0a" }}
                  >
                    EXPLORE DEPARTMENTS
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN: INTERACTIVE STANDING LINEUP ──────────────── */}
          <div
            className="relative w-full h-[340px] sm:h-[420px] lg:h-[490px] overflow-hidden select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {/* Standing Cutouts + Exact Shape Red-Orange Silhouette Mask */}
            {LEADERS.map((leader, idx) => {
              const stagger = NATURAL_STAGGER[leader.id] ?? {
                heightPct: 78 + ((idx * 3) % 8),
                xNudgePct: idx % 2 === 0 ? -0.4 : 0.4,
                yPx: idx % 2 === 0 ? 2 : -2,
                zOrder: leader.zIndex,
              };
              const leftPct = startPct + idx * stepPct + stagger.xNudgePct;
              const isActive = hoveredIdx === idx;
              const isSilhouette = hasAnyHover && !isActive;

              return (
                <div
                  key={leader.id}
                  className="pointer-events-none absolute flex items-end justify-center w-max"
                  style={{
                    left: `${leftPct.toFixed(2)}%`,
                    bottom: `${stagger.yPx}px`,
                    height: `${stagger.heightPct}%`,
                    width: "max-content",
                    zIndex: isActive ? 40 : stagger.zOrder,
                    transform: isActive
                      ? "translate3d(-50%, -18px, 0) scale(1.045)"
                      : "translate3d(-50%, 0px, 0) scale(1)",
                    transformOrigin: "bottom center",
                    filter: isActive
                      ? "drop-shadow(0 16px 26px rgba(10,10,10,0.16))"
                      : isSilhouette
                      ? "drop-shadow(-1px 0 3px rgba(145,18,0,0.22))"
                      : "drop-shadow(0 8px 14px rgba(10,10,10,0.08))",
                    transition:
                      "transform 300ms cubic-bezier(0.22, 1, 0.36, 1), filter 260ms ease",
                  }}
                >
                  {/* Full-color PNG photo layer */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={leader.image}
                    alt={leader.name}
                    draggable={false}
                    className="h-full w-auto max-w-none object-contain object-bottom block select-none"
                    style={{
                      opacity: isSilhouette ? 0 : 1,
                      transition: "opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />

                  {/* Exact-contour Red/Orange Silhouette Mask Layer */}
                  <div
                    aria-hidden
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      opacity: isSilhouette ? 1 : 0,
                      background:
                        "linear-gradient(180deg, #FF5100 0%, #EA3308 56%, #D62222 100%)",
                      maskImage: `url("${leader.image}")`,
                      WebkitMaskImage: `url("${leader.image}")`,
                      maskSize: "contain",
                      WebkitMaskSize: "contain",
                      maskRepeat: "no-repeat",
                      WebkitMaskRepeat: "no-repeat",
                      maskPosition: "bottom center",
                      WebkitMaskPosition: "bottom center",
                      transition: "opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                </div>
              );
            })}

            {/* Contiguous non-overlapping hover/click lanes across the entire lineup */}
            <div className="absolute inset-0 z-50 flex">
              {LEADERS.map((leader, idx) =>
                leader.isExternal ? (
                  <a
                    key={`lane-${leader.id}`}
                    href={leader.href}
                    target="_blank"
                    rel="noreferrer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    aria-label={`${leader.name} — ${leader.roleLine}`}
                    className="flex-1 h-full focus:outline-none cursor-pointer"
                  />
                ) : (
                  <Link
                    key={`lane-${leader.id}`}
                    href={leader.href}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    aria-label={`${leader.name} — ${leader.roleLine}`}
                    className="flex-1 h-full focus:outline-none cursor-pointer"
                  />
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
