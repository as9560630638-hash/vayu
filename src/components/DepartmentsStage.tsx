"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, SlidersHorizontal } from "lucide-react";
import RpmDepartmentDial from "./RpmDepartmentDial";
import defaultLayoutJson from "@/data/departmentsStudioLayout.json";
import type {
  DepartmentSpecItem,
  DepartmentsStudioConfig,
} from "@/lib/studioTypes";

const DEFAULT_STUDIO_CONFIG = defaultLayoutJson as DepartmentsStudioConfig;

type DepartmentsStageProps = {
  initialDeptSlug?: string | null;
  studioConfig?: DepartmentsStudioConfig;
  showStudioLink?: boolean;
};

export default function DepartmentsStage({
  initialDeptSlug = null,
  studioConfig = DEFAULT_STUDIO_CONFIG,
  showStudioLink = false,
}: DepartmentsStageProps) {
  const [liveConfig, setLiveConfig] = useState<DepartmentsStudioConfig>(studioConfig);
  const { stage, crew, kart, dial, card, departments } = liveConfig;

  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(initialDeptSlug);

  // Instant cross-tab live updates whenever saved from /departments/studio
  useEffect(() => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel("vayu_departments_studio");
    ch.onmessage = (ev) => {
      if (ev.data?.type === "layout-saved" && ev.data?.config) {
        setLiveConfig(ev.data.config as DepartmentsStudioConfig);
      }
    };
    return () => ch.close();
  }, []);

  const activeDept: DepartmentSpecItem | null = activeSlug
    ? departments.find((d) => d.slug === activeSlug) ?? null
    : null;

  const hoveredDept: DepartmentSpecItem | null = hoveredSlug
    ? departments.find((d) => d.slug === hoveredSlug) ?? null
    : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeSlug) setActiveSlug(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSlug]);

  const selectDepartment = (dept: DepartmentSpecItem) => {
    setActiveSlug(dept.slug);
    setHoveredSlug(null);
  };

  const resetToOverview = () => {
    setActiveSlug(null);
    setHoveredSlug(null);
  };

  const totalCountLabel = String(departments.length).padStart(2, "0");

  return (
    <section
      className="relative flex-1 flex flex-col justify-between overflow-hidden lg:h-[calc(100vh-68px)] lg:min-h-[620px] lg:max-h-[940px]"
      style={{
        background:
          "radial-gradient(ellipse 78% 70% at 40% 42%, #ffffff 0%, #f5f3ed 55%, #ebe8de 100%)",
      }}
    >
      {/* Subtle studio softbox & warm #FF4F00 rim atmosphere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: activeDept
            ? "radial-gradient(circle 440px at 25% 52%, rgba(255,79,0,0.095) 0%, transparent 72%)"
            : "radial-gradient(circle 580px at 36% 54%, rgba(255,255,255,0.68) 0%, transparent 75%)",
          transition: "background 550ms ease",
        }}
      />

      {/* Full-Width Stage Container cleared cleanly past the left FloatingSideMenu */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-6 md:pl-20 md:pr-6 pt-3 pb-3 sm:pt-4 sm:pb-3.5">
        {/* Top Wordmark Header + optional Canva Studio shortcut in dev */}
        <div className="shrink-0 flex items-start justify-between gap-4">
          <div
            className="transition-all duration-500 ease-out"
            style={{
              opacity: activeDept ? 0.65 : 1,
              transform: activeDept ? "translateY(-2px) scale(0.96)" : "translateY(0) scale(1)",
              transformOrigin: "left top",
            }}
          >
            <div className="flex items-center gap-2.5 mb-0.5">
              <span
                className="vd-wordmark-thin text-[0.68rem] tracking-[0.2em]"
                style={{ color: "var(--ink)" }}
              >
                {stage.headerEyebrow}
              </span>
              <span
                className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: activeDept ? "#FF4F00" : "var(--ink-muted)" }}
              >
                {activeDept
                  ? `${activeDept.code} / ${activeDept.name}`
                  : stage.headerSubtitle}
              </span>
            </div>
            <h1
              className="vd-wordmark-pixel tracking-tight leading-none"
              style={{ fontSize: "clamp(1.6rem, 2.75vw, 2.35rem)" }}
            >
              {stage.headerTitle}
            </h1>
          </div>

          {showStudioLink && (
            <Link
              href="/departments/studio"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] transition-all hover:scale-[1.03]"
              style={{
                background: "rgba(255,255,255,0.88)",
                border: "1px solid rgba(255,79,0,0.3)",
                color: "#18181b",
                boxShadow: "0 4px 14px rgba(10,10,10,0.06)",
              }}
            >
              <SlidersHorizontal className="w-3 h-3" style={{ color: "#FF4F00" }} />
              Canva Studio Editor
            </Link>
          )}
        </div>

        {/* Interactive Stage Grid */}
        <div
          className={
            activeDept
              ? "flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1.06fr_0.72fr_0.92fr] items-center gap-4 lg:gap-2 py-1"
              : "flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1.46fr_0.94fr] items-center gap-4 lg:gap-2 py-0.5"
          }
        >
          {/* ── LEFT STAGE: CREW CUTOUTS + FOREGROUND RUDRA #02 KART ── */}
          <div
            className="order-1 relative w-full mx-auto h-[370px] sm:h-[445px] lg:h-[clamp(450px,69vh,630px)] transition-all duration-500"
            onClick={() => {
              if (activeDept) resetToOverview();
            }}
            title={activeDept ? "Click stage to show full crew" : undefined}
          >
            {/* Layer 1: Individual Full-Body Team Lead PNG Cutouts */}
            {crew
              .filter((m) => m.visible !== false)
              .map((member) => {
                const isSelectedHod = activeDept?.hodMemberId === member.id;
                const isOtherHidden = activeDept !== null && !isSelectedHod;
                const isHoverSpotlit = !activeDept && hoveredDept?.hodMemberId === member.id;
                const isHoverDimmed =
                  !activeDept && hoveredDept !== null && hoveredDept.hodMemberId !== member.id;

                const targetLeft = isSelectedHod ? member.focusLeftPct : member.overviewLeftPct;
                const targetBottom = isSelectedHod ? member.focusBottomPct : member.overviewBottomPct;
                const scale = isSelectedHod
                  ? member.focusScale
                  : isOtherHidden
                  ? member.baseScale * 0.9
                  : isHoverSpotlit
                  ? member.baseScale * 1.03
                  : member.baseScale;
                const flipScale = member.flipX ? -1 : 1;
                const rot = member.rotationDeg ?? 0;

                return (
                  <div
                    key={member.id}
                    className="pointer-events-none absolute flex flex-col items-center w-max"
                    style={{
                      left: `${targetLeft}%`,
                      bottom: `${targetBottom}%`,
                      height: "84%",
                      width: "max-content",
                      zIndex: isSelectedHod ? 10 : member.zIndex,
                      opacity: isOtherHidden ? 0 : isHoverDimmed ? 0.5 : 1,
                      transform: `translate3d(-50%, ${isOtherHidden ? "10px" : "0px"}, 0) rotate(${rot}deg) scale(${(scale * flipScale).toFixed(3)}, ${scale.toFixed(3)})`,
                      transformOrigin: "bottom center",
                      filter: isOtherHidden
                        ? "blur(3px)"
                        : isSelectedHod
                        ? "drop-shadow(0 12px 20px rgba(10,10,10,0.12)) drop-shadow(0 0 22px rgba(255,79,0,0.14))"
                        : isHoverSpotlit
                        ? "drop-shadow(0 10px 18px rgba(255,79,0,0.18))"
                        : "drop-shadow(0 8px 14px rgba(10,10,10,0.09))",
                      transition:
                        "left 660ms cubic-bezier(0.22, 1, 0.36, 1), bottom 660ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, transform 640ms cubic-bezier(0.22, 1, 0.36, 1), filter 420ms ease",
                    }}
                  >
                    {(isSelectedHod || isHoverSpotlit) && (
                      <div
                        aria-hidden
                        className="absolute inset-x-0 top-[8%] bottom-[12%] -z-10 rounded-full"
                        style={{
                          background:
                            "radial-gradient(ellipse at center, rgba(255,79,0,0.22) 0%, rgba(255,79,0,0.06) 52%, transparent 74%)",
                          filter: "blur(18px)",
                        }}
                      />
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={member.image}
                      alt={member.roleTag}
                      draggable={false}
                      className="h-full w-auto max-w-none object-contain select-none"
                    />
                  </div>
                );
              })}

            {/* Layer 2: Rudra #02 Kart PNG */}
            {kart.visible !== false && (
              <div
                className="pointer-events-none absolute flex flex-col items-center"
                style={{
                  left: `${activeDept ? kart.focusLeftPct : kart.overviewLeftPct}%`,
                  bottom: `${activeDept ? kart.focusBottomPct : kart.overviewBottomPct}%`,
                  zIndex: activeDept ? kart.focusZIndex : kart.overviewZIndex,
                  width: activeDept
                    ? `clamp(290px, ${kart.focusWidthPct}%, ${kart.focusMaxWidthPx}px)`
                    : `clamp(340px, ${kart.overviewWidthPct}%, ${kart.overviewMaxWidthPx}px)`,
                  transform: `translate3d(-50%, 0, 0) rotate(${activeDept ? kart.focusRotationDeg : kart.overviewRotationDeg}deg) scale(${
                    (activeDept ? kart.focusScale : kart.overviewScale) *
                    ((activeDept ? kart.focusFlipX : kart.overviewFlipX) ? -1 : 1)
                  }, ${activeDept ? kart.focusScale : kart.overviewScale})`,
                  transformOrigin: "bottom center",
                  transition:
                    "left 660ms cubic-bezier(0.22, 1, 0.36, 1), bottom 660ms cubic-bezier(0.22, 1, 0.36, 1), width 660ms cubic-bezier(0.22, 1, 0.36, 1), transform 660ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={kart.image}
                  alt="Rudra #02 Racing Go-Kart"
                  draggable={false}
                  className="w-full h-auto object-contain select-none"
                />
              </div>
            )}

            {/* Subtle active HOD stage indicator label in State 2 */}
            {activeDept && (
              <div
                className="hidden sm:flex items-center gap-2 absolute left-3 top-2 z-30 pointer-events-none"
                style={{
                  animation: "vdFadeSlideUp 380ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: "#FF4F00" }}
                />
                <span
                  className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em]"
                  style={{ color: "#141416" }}
                >
                  {activeDept.hodLabel}
                </span>
              </div>
            )}
          </div>

          {/* ── RIGHT / CENTER RPM DIAL & VAR 2B SHOWCASE CARD ── */}
          {!activeDept ? (
            <div
              key="state-1-rpm"
              className="order-2 flex items-center justify-center lg:justify-end pr-0 lg:pr-1"
              style={{
                animation: "vdFadeScaleIn 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <RpmDepartmentDial
                variant="full"
                dialConfig={dial}
                departments={departments}
                activeSlug={activeSlug}
                hoveredSlug={hoveredSlug}
                onHoverSlug={setHoveredSlug}
                onSelect={selectDepartment}
              />
            </div>
          ) : (
            <>
              <div
                key="state-2-rpm-compact"
                className="order-3 lg:order-2 flex items-center justify-center py-2 lg:py-0"
                style={{
                  animation: "vdFadeScaleIn 400ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <RpmDepartmentDial
                  variant="compact"
                  dialConfig={dial}
                  departments={departments}
                  activeSlug={activeDept.slug}
                  hoveredSlug={hoveredSlug}
                  onHoverSlug={setHoveredSlug}
                  onSelect={selectDepartment}
                  onResetOverview={resetToOverview}
                />
              </div>

              <div className="order-2 lg:order-3 flex items-center justify-center lg:justify-end">
                <article
                  key={activeDept.slug}
                  className="relative w-full overflow-hidden flex flex-col justify-between p-5 sm:p-6 lg:min-h-[430px] lg:max-h-[calc(100vh-160px)]"
                  style={{
                    maxWidth: `${card.maxWidthPx}px`,
                    transform: `translate3d(${card.offsetX}px, ${card.offsetY}px, 0) scale(${card.scale})`,
                    transformOrigin: "center center",
                    borderRadius: 26,
                    background: `linear-gradient(142deg, rgba(255,255,255,${card.glassOpacity}) 0%, rgba(255,255,255,${Math.max(0.55, card.glassOpacity - 0.18).toFixed(2)}) 54%, rgba(255,255,255,${Math.max(0.65, card.glassOpacity - 0.08).toFixed(2)}) 100%)`,
                    backdropFilter: "blur(30px) saturate(1.85) brightness(1.03)",
                    WebkitBackdropFilter: "blur(30px) saturate(1.85) brightness(1.03)",
                    border: "1px solid rgba(255,255,255,0.92)",
                    boxShadow:
                      "0 1.5px 0 rgba(255,255,255,1) inset, 1.5px 0 0 rgba(255,255,255,0.7) inset, 0 22px 54px rgba(10,10,10,0.09), 0 4px 16px rgba(255,79,0,0.06)",
                    animation: "vdCardSlideIn 460ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -top-24 -left-20 w-64 h-64 rounded-full"
                    style={{
                      background:
                        "radial-gradient(circle at center, rgba(255,255,255,0.85) 0%, transparent 65%)",
                      filter: "blur(10px)",
                    }}
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -bottom-24 -right-20 w-72 h-64 rounded-full"
                    style={{
                      background: `radial-gradient(ellipse at center, rgba(255,79,0,${card.glowOpacity}) 0%, rgba(255,79,0,${(card.glowOpacity * 0.375).toFixed(3)}) 45%, transparent 72%)`,
                      filter: "blur(16px)",
                    }}
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full"
                      style={{
                        background: "rgba(255,255,255,0.9)",
                        border: "1px solid rgba(10,10,10,0.07)",
                        boxShadow: "0 1px 4px rgba(10,10,10,0.04)",
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: "#FF4F00" }}
                      />
                      <span
                        className="font-mono-tech text-[9.5px] font-bold uppercase tracking-[0.13em] truncate"
                        style={{ color: "#141416" }}
                      >
                        {activeDept.hodName} · {activeDept.name}
                      </span>
                    </div>
                    <span
                      className="font-mono-tech text-[10.5px] font-bold tracking-[0.14em] shrink-0"
                      style={{ color: "#52525b" }}
                    >
                      {activeDept.code} / {totalCountLabel}
                    </span>
                  </div>

                  <div
                    className="relative z-10 my-3 flex items-center justify-center"
                    style={{ height: `${card.partHeightPx}px` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeDept.componentImage}
                      alt={activeDept.componentTitle}
                      draggable={false}
                      className="max-h-full max-w-[92%] object-contain select-none"
                      style={{
                        transform: `scale(${card.partScale})`,
                        filter:
                          "drop-shadow(0 18px 26px rgba(10,10,10,0.16)) drop-shadow(0 4px 12px rgba(255,79,0,0.1))",
                      }}
                    />
                  </div>

                  <div className="relative z-10 space-y-2.5">
                    <div>
                      <h2
                        className="font-sans font-bold text-lg sm:text-[1.22rem] leading-tight tracking-tight"
                        style={{ color: "#0a0a0a" }}
                      >
                        {activeDept.componentTitle}
                      </h2>
                      <p
                        className="text-[12.5px] sm:text-[13px] leading-relaxed mt-1.5"
                        style={{ color: "#3f3f46" }}
                      >
                        {activeDept.description}
                      </p>
                    </div>

                    <div
                      className="grid grid-cols-2 gap-3 pt-2.5"
                      style={{ borderTop: "1px solid rgba(10,10,10,0.08)" }}
                    >
                      {activeDept.highlights.map((h) => (
                        <div key={h.label}>
                          <div
                            className="font-mono-tech text-[9px] uppercase tracking-[0.14em]"
                            style={{ color: "#52525b" }}
                          >
                            {h.label}
                          </div>
                          <div
                            className="font-sans font-semibold text-xs sm:text-[12.5px] mt-0.5"
                            style={{ color: "#0a0a0a" }}
                          >
                            {h.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <Link
                        href={`/apply?subTeam=${encodeURIComponent(activeDept.applySubTeam)}`}
                        className="inline-flex items-center gap-1 font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.13em] transition-opacity hover:opacity-75"
                        style={{ color: "#FF4F00" }}
                      >
                        Apply to {activeDept.dialLabel}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      {activeDept.hasSpecsDeepLink && (
                        <Link
                          href="/specs"
                          className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors hover:text-black"
                          style={{ color: "#52525b" }}
                        >
                          Full 3D Specs
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            </>
          )}
        </div>

        {/* Bottom Hairline Bar */}
        <footer
          className="shrink-0 pt-2 mt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          style={{ borderTop: "1px solid rgba(10,10,10,0.09)" }}
        >
          {!activeDept ? (
            <>
              <span
                className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: "#3f3f46" }}
              >
                {stage.footerOverviewLeft}
              </span>
              <span
                className="font-mono-tech text-[10px] uppercase tracking-[0.15em]"
                style={{ color: "#52525b" }}
              >
                {stage.footerOverviewRight}
              </span>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={resetToOverview}
                className="inline-flex items-center gap-2 font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.15em] cursor-pointer text-left transition-colors hover:text-[#FF4F00]"
                style={{ color: "#0a0a0a" }}
              >
                <ArrowLeft className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                ALL CREW ({crew.filter((m) => m.visible !== false).length} LEADS)
              </button>
              <span
                className="font-mono-tech text-[10px] uppercase tracking-[0.14em]"
                style={{ color: "#52525b" }}
              >
                SECTOR {activeDept.code} · {activeDept.name} · SWITCH ON CENTER RPM DIAL OR CLICK STAGE TO RESET
              </span>
            </>
          )}
        </footer>
      </div>

      <style jsx>{`
        @keyframes vdCardSlideIn {
          from {
            opacity: 0;
            transform: translate3d(24px, 0, 0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        @keyframes vdFadeScaleIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes vdFadeSlideUp {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </section>
  );
}
