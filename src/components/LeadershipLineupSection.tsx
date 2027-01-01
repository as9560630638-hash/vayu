"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import defaultLayoutJson from "@/data/leadershipLineupLayout.json";
import type { LeadershipLineupConfig } from "@/lib/leadershipStudioTypes";

const DEFAULT_LINEUP_CONFIG = defaultLayoutJson as LeadershipLineupConfig;

type LeadershipLineupSectionProps = {
  eyebrow?: string;
  sectionId?: string;
  initialConfig?: LeadershipLineupConfig;
};

export default function LeadershipLineupSection({
  eyebrow,
  sectionId = "leadership",
  initialConfig = DEFAULT_LINEUP_CONFIG,
}: LeadershipLineupSectionProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const visibleLeaders = initialConfig.leaders.filter((m) => m.visible !== false);
  const activeLeader = hoveredIdx !== null ? visibleLeaders[hoveredIdx] ?? null : null;
  const hasAnyHover = hoveredIdx !== null && activeLeader !== null;

  const advisorCount = visibleLeaders.filter((m) =>
    m.roleLine.toUpperCase().includes("FACULTY")
  ).length;
  const teamLeadCount = Math.max(0, visibleLeaders.length - advisorCount);
  const resolvedEyebrow = eyebrow ?? initialConfig.eyebrow;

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
              <div className="vd-eyebrow">{resolvedEyebrow}</div>
              <h2
                className="vd-heading mt-2.5"
                style={{ fontSize: "clamp(1.75rem, 2.75vw, 2.45rem)" }}
              >
                {initialConfig.heading}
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
                    {String(visibleLeaders.length).padStart(2, "0")} LEADERS
                  </div>

                  <h3
                    className="font-display font-black uppercase tracking-tight leading-[0.98] mt-3.5"
                    style={{
                      fontSize: "clamp(1.4rem, 2.05vw, 1.85rem)",
                      color: "#0a0a0a",
                    }}
                  >
                    {initialConfig.defaultTitle}
                  </h3>

                  <div
                    className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.13em] mt-1.5"
                    style={{ color: "#FF4F00" }}
                  >
                    {String(advisorCount).padStart(2, "0")} ADVISOR ·{" "}
                    {String(teamLeadCount).padStart(2, "0")} TEAM LEADS
                  </div>

                  <p
                    className="text-[13px] sm:text-[13.5px] leading-relaxed mt-3 max-w-xs"
                    style={{ color: "#52525b" }}
                  >
                    {initialConfig.defaultSummary}
                  </p>

                  <Link
                    href={initialConfig.defaultHref}
                    className="inline-flex items-center gap-1.5 mt-4 font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.15em] transition-colors hover:text-[#FF4F00]"
                    style={{ color: "#0a0a0a" }}
                  >
                    {initialConfig.defaultCtaLabel}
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
            {visibleLeaders.map((leader, idx) => {
              const isActive = hoveredIdx === idx;
              const isSilhouette = hasAnyHover && !isActive;
              const flip = leader.flipX ? -1 : 1;
              const rot = leader.rotationDeg ?? 0;

              return (
                <div
                  key={leader.id}
                  className="pointer-events-none absolute flex items-end justify-center w-max"
                  style={{
                    left: `${leader.leftPct.toFixed(2)}%`,
                    bottom: `${leader.yPx}px`,
                    height: `${leader.heightPct}%`,
                    width: "max-content",
                    zIndex: isActive ? 40 : leader.zOrder,
                    transform: isActive
                      ? `translate3d(-50%, -18px, 0) rotate(${rot}deg) scale(${(1.045 * flip).toFixed(3)}, 1.045)`
                      : `translate3d(-50%, 0px, 0) rotate(${rot}deg) scale(${flip}, 1)`,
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
              {visibleLeaders.map((leader, idx) =>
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
