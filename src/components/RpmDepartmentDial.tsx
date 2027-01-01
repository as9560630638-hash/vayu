"use client";

import { ArrowLeft } from "lucide-react";
import type { DepartmentSpecItem, DialConfig } from "@/lib/studioTypes";
import defaultLayoutJson from "@/data/departmentsStudioLayout.json";

const DEFAULT_DIAL_CONFIG = defaultLayoutJson.dial as DialConfig;

type RpmDepartmentDialProps = {
  departments: DepartmentSpecItem[];
  variant: "full" | "compact";
  dialConfig?: DialConfig;
  activeSlug: string | null;
  hoveredSlug: string | null;
  onHoverSlug: (slug: string | null) => void;
  onSelect: (dept: DepartmentSpecItem) => void;
  onResetOverview?: () => void;
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function polar(cx: number, cy: number, rx: number, ry: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: round2(cx + rx * Math.cos(rad)),
    y: round2(cy + ry * Math.sin(rad)),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const s = polar(cx, cy, r, r, startDeg);
  const e = polar(cx, cy, r, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
}

function formatRpm(rpm: number): string {
  return String(rpm).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export default function RpmDepartmentDial({
  departments,
  variant,
  dialConfig = DEFAULT_DIAL_CONFIG,
  activeSlug,
  hoveredSlug,
  onHoverSlug,
  onSelect,
  onResetOverview,
}: RpmDepartmentDialProps) {
  const count = departments.length;
  const targetSlug = hoveredSlug ?? activeSlug;
  const targetIdx = targetSlug
    ? departments.findIndex((d) => d.slug === targetSlug)
    : -1;
  const targetDept = targetIdx >= 0 ? departments[targetIdx] : null;
  const displayRpm = targetDept ? targetDept.rpm : 1400;

  if (variant === "compact") {
    /* ── STATE 2 PERSISTENT COMPACT CURVED D-ARC NAMED SELECTOR ── */
    const VW = 305;
    const VH = 365;
    const CX = 20;
    const CY = 182;
    const START = -66;
    const SWEEP = 132;
    const STEP = count > 1 ? SWEEP / (count - 1) : 0;
    const OUTER_R = dialConfig.focusOuterR;
    const INNER_R = dialConfig.focusInnerR;
    const LABEL_R = dialConfig.focusLabelR;
    const COMPACT_HUB_R = dialConfig.focusHubR;
    const labelPx = dialConfig.focusLabelPx;
    const needleDeg = round2(targetIdx >= 0 ? START + targetIdx * STEP : START);
    const needleCss = round2(needleDeg + 90);
    const needleLen = round2(Math.max(30, OUTER_R - 8));
    const compactSweepR = INNER_R + 5;
    const compactSweepLen = round2(compactSweepR * ((SWEEP * Math.PI) / 180));
    const compactFraction = count > 1 && targetIdx >= 0 ? targetIdx / (count - 1) : 0;
    const compactDashOffset = round2(compactSweepLen * (1 - compactFraction));

    const minorSubSteps = Math.max(1, (count - 1) * 5);
    const ticks = Array.from({ length: minorSubSteps + 1 }, (_, i) => {
      const deg = round2(START + (i / minorSubSteps) * SWEEP);
      const isMajor = i % 5 === 0;
      const majorIdx = Math.round(i / 5);
      const isRedline = i / minorSubSteps >= 0.78;
      const p1 = polar(
        CX,
        CY,
        isMajor ? INNER_R - 2 : OUTER_R - 5.5,
        isMajor ? INNER_R - 2 : OUTER_R - 5.5,
        deg
      );
      const p2 = polar(
        CX,
        CY,
        isMajor ? OUTER_R + 2.5 : OUTER_R - 0.5,
        isMajor ? OUTER_R + 2.5 : OUTER_R - 0.5,
        deg
      );
      return { deg, isMajor, majorIdx, isRedline, p1, p2 };
    });

    return (
      <div
        className="relative select-none mx-auto flex flex-col items-start"
        style={{
          width: "min(100%, 305px)",
          transform: `translate3d(${round2(dialConfig.focusOffsetX)}px, ${round2(dialConfig.focusOffsetY)}px, 0) scale(${round2(dialConfig.focusScale)})`,
          transformOrigin: "center center",
        }}
        onMouseLeave={() => onHoverSlug(null)}
      >
        {/* Top inline RPM readout + quick All Crew reset */}
        <div className="flex items-center justify-between w-full mb-1.5 pl-1 pr-2">
          <div className="flex items-baseline gap-1.5">
            <span
              className="font-mono-tech font-bold tabular-nums text-base"
              style={{ color: "#0a0a0a" }}
            >
              {formatRpm(displayRpm)}
            </span>
            <span
              className="font-mono-tech text-[10px] font-bold tracking-[0.15em]"
              style={{ color: "#FF4F00" }}
            >
              RPM
            </span>
          </div>
          {onResetOverview && (
            <button
              type="button"
              onClick={onResetOverview}
              className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors hover:text-[#FF4F00]"
              style={{ color: "#18181b" }}
            >
              <ArrowLeft className="w-3 h-3" style={{ color: "#FF4F00" }} />
              ALL CREW
            </button>
          )}
        </div>

        <div
          className="relative w-full"
          style={{ aspectRatio: `${VW} / ${VH}` }}
        >
          <svg
            viewBox={`0 0 ${VW} ${VH}`}
            className="w-full h-full overflow-visible"
            aria-hidden
          >
            <path
              d={describeArc(CX, CY, OUTER_R, START, START + SWEEP)}
              fill="none"
              stroke="rgba(10,10,10,0.22)"
              strokeWidth={1.3}
              strokeLinecap="round"
            />
            <path
              d={describeArc(CX, CY, INNER_R, START, START + SWEEP)}
              fill="none"
              stroke="rgba(10,10,10,0.1)"
              strokeWidth={0.9}
              strokeLinecap="round"
            />
            <path
              d={describeArc(CX, CY, OUTER_R - 2.5, START + SWEEP * 0.78, START + SWEEP)}
              fill="none"
              stroke="#FF4F00"
              strokeOpacity={0.85}
              strokeWidth={2.75}
              strokeLinecap="round"
            />
            <path
              d={describeArc(CX, CY, compactSweepR, START, START + SWEEP)}
              fill="none"
              stroke="#FF4F00"
              strokeOpacity={0.88}
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeDasharray={`${compactSweepLen} ${compactSweepLen + 24}`}
              style={{
                strokeDashoffset: compactDashOffset,
                transition: "stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {ticks.map((t, idx) => {
              const isAct = t.isMajor && t.majorIdx === targetIdx;
              return (
                <line
                  key={idx}
                  x1={t.p1.x}
                  y1={t.p1.y}
                  x2={t.p2.x}
                  y2={t.p2.y}
                  stroke={
                    isAct || t.isRedline
                      ? "#FF4F00"
                      : t.isMajor
                      ? "#0a0a0a"
                      : "rgba(10,10,10,0.38)"
                  }
                  strokeWidth={isAct ? 2.5 : t.isMajor ? 1.65 : 0.85}
                  strokeLinecap="round"
                />
              );
            })}

            <g
              style={{
                transform: `translate(${CX}px, ${CY}px) rotate(${needleCss}deg)`,
                transformOrigin: "0px 0px",
                transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <polygon points="-2.4,0 2.4,0 1.2,12 -1.2,12" fill="#18181b" />
              <polygon points={`-2.2,0 2.2,0 0.6,-${needleLen} -0.6,-${needleLen}`} fill="#FF4F00" />
            </g>

            <circle
              cx={CX}
              cy={CY}
              r={COMPACT_HUB_R}
              fill="rgba(255,255,255,0.9)"
              stroke="rgba(10,10,10,0.14)"
              strokeWidth={1}
            />
            <circle cx={CX} cy={CY} r={5} fill="#0a0a0a" />
            <circle cx={CX} cy={CY} r={2} fill="#FF4F00" />
          </svg>

          {departments.map((dept, i) => {
            const deg = START + i * STEP;
            const pos = polar(CX, CY, LABEL_R, LABEL_R, deg);
            const leftPct = round2((pos.x / VW) * 100);
            const topPct = round2((pos.y / VH) * 100);
            const isSelected = dept.slug === activeSlug;
            const isHovered = dept.slug === hoveredSlug;

            return (
              <button
                key={dept.slug}
                type="button"
                onMouseEnter={() => onHoverSlug(dept.slug)}
                onFocus={() => onHoverSlug(dept.slug)}
                onClick={() => onSelect(dept)}
                className="absolute inline-flex items-center gap-1.5 cursor-pointer focus:outline-none py-1 px-0.5 whitespace-nowrap transition-transform duration-150"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: `translate(0%, -50%)${isSelected || isHovered ? " translateX(3px)" : ""}`,
                }}
              >
                <span
                  className="font-mono-tech text-[10px] font-bold tracking-[0.06em]"
                  style={{ color: isSelected || isHovered ? "#FF4F00" : "#27272a" }}
                >
                  {dept.code}
                </span>
                <span
                  className="font-sans leading-none"
                  style={{
                    fontSize: `${round2(labelPx)}px`,
                    color: isSelected ? "#FF4F00" : isHovered ? "#000000" : "#141417",
                    fontWeight: isSelected || isHovered ? 700 : 600,
                  }}
                >
                  {dept.dialLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* ── STATE 1 OVERVIEW: CONFIGURABLE RPM TACHOMETER ── */
  const VIEW_W = 580;
  const VIEW_H = 390;
  const CX = 285;
  const CY = 210;
  const START_DEG = dialConfig.overviewStartDeg;
  const SWEEP_DEG = dialConfig.overviewSweepDeg;
  const OUTER_R = dialConfig.overviewOuterR;
  const TRACK_INNER_R = dialConfig.overviewInnerR;
  const HUB_R = dialConfig.overviewHubR;
  const LABEL_RX = dialConfig.overviewLabelRx;
  const LABEL_RY = dialConfig.overviewLabelRy;
  const labelPx = dialConfig.overviewLabelPx;

  const safeSweepDeg = Math.min(359.5, Math.max(1, SWEEP_DEG));
  const stepDeg = count > 1 ? safeSweepDeg / (count - 1) : 0;
  const activeSpanDeg =
    targetIdx >= 0 ? targetIdx * stepDeg : Math.min(12, safeSweepDeg);
  const targetAngle = round2(START_DEG + activeSpanDeg);
  const needleRotateCss = round2(targetAngle + 90);
  const fullNeedleLen = round2(Math.max(24, OUTER_R - 8));

  const sweepR = TRACK_INNER_R + 6;
  const sweepTotalLen = round2(sweepR * ((safeSweepDeg * Math.PI) / 180));
  const sweepFraction = Math.max(0, Math.min(1, activeSpanDeg / safeSweepDeg));
  const sweepDashOffset = round2(sweepTotalLen * (1 - sweepFraction));

  const minorSteps = Math.max(1, (count - 1) * 6);
  const minorTicks = Array.from({ length: minorSteps + 1 }, (_, i) => {
    const deg = round2(START_DEG + (i / minorSteps) * safeSweepDeg);
    const isMajor = i % 6 === 0;
    const majorIdx = Math.round(i / 6);
    const isRedline = i / minorSteps >= 0.78;
    const rOut = isMajor ? OUTER_R + 2.5 : OUTER_R - 1;
    const rIn = isMajor ? TRACK_INNER_R - 3 : OUTER_R - 7.5;
    const p1 = polar(CX, CY, rIn, rIn, deg);
    const p2 = polar(CX, CY, rOut, rOut, deg);
    return { deg, isMajor, majorIdx, isRedline, p1, p2 };
  });

  const redlineStart = START_DEG + safeSweepDeg * 0.78;
  const redlineEnd = START_DEG + safeSweepDeg;
  const activeRayStart =
    targetIdx >= 0 ? polar(CX, CY, OUTER_R + 2.5, OUTER_R + 2.5, targetAngle) : null;
  const activeRayEnd =
    targetIdx >= 0 ? polar(CX, CY, LABEL_RX - 10, LABEL_RY - 8, targetAngle) : null;

  return (
    <div
      className="relative select-none mx-auto lg:ml-auto lg:mr-0"
      style={{
        width: "min(94vw, 520px)",
        aspectRatio: `${VIEW_W} / ${VIEW_H}`,
        transform: `translate3d(${round2(dialConfig.overviewOffsetX)}px, ${round2(dialConfig.overviewOffsetY)}px, 0) scale(${round2(dialConfig.overviewScale)})`,
        transformOrigin: "center center",
      }}
      onMouseLeave={() => onHoverSlug(null)}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="w-full h-full overflow-visible"
        aria-hidden
      >
        <defs>
          <radialGradient id="rpmHubGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="rgba(255,79,0,0.22)" />
            <stop offset="65%" stopColor="rgba(255,79,0,0.06)" />
            <stop offset="100%" stopColor="rgba(255,79,0,0)" />
          </radialGradient>
          <linearGradient id="rpmSweepOrange" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff7b3b" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FF4F00" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <circle cx={CX} cy={CY} r={HUB_R + 24} fill="url(#rpmHubGlow)" />

        <path
          d={describeArc(CX, CY, OUTER_R, START_DEG, START_DEG + safeSweepDeg)}
          fill="none"
          stroke="rgba(10,10,10,0.28)"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <path
          d={describeArc(CX, CY, TRACK_INNER_R, START_DEG, START_DEG + safeSweepDeg)}
          fill="none"
          stroke="rgba(10,10,10,0.14)"
          strokeWidth={1}
          strokeLinecap="round"
        />
        <path
          d={describeArc(CX, CY, OUTER_R - 3, redlineStart, redlineEnd)}
          fill="none"
          stroke="#FF4F00"
          strokeOpacity={0.86}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <path
          d={describeArc(CX, CY, sweepR, START_DEG, START_DEG + safeSweepDeg)}
          fill="none"
          stroke="url(#rpmSweepOrange)"
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeDasharray={`${sweepTotalLen} ${sweepTotalLen + 24}`}
          style={{
            strokeDashoffset: sweepDashOffset,
            transition: "stroke-dashoffset 440ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />

        {minorTicks.map((t, idx) => {
          const isActiveMajor = t.isMajor && t.majorIdx === targetIdx;
          return (
            <line
              key={idx}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke={
                isActiveMajor || t.isRedline
                  ? "#FF4F00"
                  : t.isMajor
                  ? "#0a0a0a"
                  : "rgba(10,10,10,0.48)"
              }
              strokeWidth={isActiveMajor ? 2.75 : t.isMajor ? 1.85 : 0.9}
              strokeLinecap="round"
            />
          );
        })}

        {activeRayStart && activeRayEnd && (
          <g>
            <line
              x1={activeRayStart.x}
              y1={activeRayStart.y}
              x2={activeRayEnd.x}
              y2={activeRayEnd.y}
              stroke="#FF4F00"
              strokeWidth={1.75}
              strokeLinecap="round"
            />
            <circle cx={activeRayEnd.x} cy={activeRayEnd.y} r={3.2} fill="#FF4F00" />
          </g>
        )}

        <g
          style={{
            transform: `translate(${CX}px, ${CY}px) rotate(${needleRotateCss}deg)`,
            transformOrigin: "0px 0px",
            transition: "transform 440ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <polygon points="-2.5,0 2.5,0 1.4,14 -1.4,14" fill="#18181b" />
          <polygon points={`-2.4,0 2.4,0 0.7,-${fullNeedleLen} -0.7,-${fullNeedleLen}`} fill="#FF4F00" />
        </g>

        <circle
          cx={CX}
          cy={CY}
          r={HUB_R}
          fill="rgba(255,255,255,0.9)"
          stroke="rgba(255,255,255,0.98)"
          strokeWidth={1.2}
        />
        <circle
          cx={CX}
          cy={CY}
          r={HUB_R}
          fill="none"
          stroke="rgba(10,10,10,0.13)"
          strokeWidth={0.95}
        />
        <circle
          cx={CX}
          cy={CY}
          r={Math.max(4, round2(HUB_R - 5.5))}
          fill="none"
          stroke="rgba(255,79,0,0.17)"
          strokeWidth={0.8}
        />
        <circle cx={CX} cy={CY} r={5.6} fill="#0a0a0a" />
        <circle cx={CX} cy={CY} r={2.3} fill="#FF4F00" />
      </svg>

      {/* Digital Telemetry Counter Centered Under Dial Ring */}
      <div
        className="absolute text-center pointer-events-none"
        style={{
          left: `${round2((CX / VIEW_W) * 100)}%`,
          top: "78%",
          transform: "translateX(-50%)",
        }}
      >
        <div className="flex items-baseline justify-center gap-1.5">
          <span
            className="font-mono-tech font-bold tabular-nums tracking-tight"
            style={{ fontSize: "clamp(1.05rem, 1.35vw, 1.25rem)", color: "#0a0a0a" }}
          >
            {formatRpm(displayRpm)}
          </span>
          <span
            className="font-mono-tech font-bold text-[10.5px] tracking-[0.16em]"
            style={{ color: "#FF4F00" }}
          >
            RPM
          </span>
        </div>
        <div
          className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.15em] mt-0.5 whitespace-nowrap"
          style={{ color: targetDept ? "#FF4F00" : "#18181b" }}
        >
          {targetDept ? `OPEN · ${targetDept.dialLabel}` : "SELECT DIVISION"}
        </div>
      </div>

      {/* Crisp Dark Single-Line Orbital Labels */}
      {departments.map((dept, i) => {
        const deg = START_DEG + i * stepDeg;
        const pos = polar(CX, CY, LABEL_RX, LABEL_RY, deg);
        const leftPct = round2((pos.x / VIEW_W) * 100);
        const topPct = round2((pos.y / VIEW_H) * 100);
        const isHovered = dept.slug === hoveredSlug;

        const normDeg = ((deg % 360) + 360) % 360;
        const isTopCenter = Math.abs(normDeg - 270) < 10;
        const isLeftSide = normDeg > 90 && normDeg < 270 && !isTopCenter;
        const transform = isTopCenter
          ? "translate(-50%, -100%)"
          : isLeftSide
          ? "translate(-100%, -50%)"
          : "translate(0%, -50%)";

        return (
          <button
            key={dept.slug}
            type="button"
            onMouseEnter={() => onHoverSlug(dept.slug)}
            onFocus={() => onHoverSlug(dept.slug)}
            onClick={() => onSelect(dept)}
            className="group absolute inline-flex items-baseline gap-1.5 cursor-pointer focus:outline-none py-1 px-1 transition-transform duration-200 whitespace-nowrap"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              transform: `${transform}${isHovered ? " scale(1.06)" : ""}`,
            }}
            aria-label={`Select ${dept.name} department`}
          >
            {isLeftSide ? (
              <>
                <span
                  className="font-sans leading-none transition-colors"
                  style={{
                    fontSize: `clamp(11px, 1.05vw, ${round2(labelPx)}px)`,
                    color: isHovered ? "#000000" : "#0f0f12",
                    fontWeight: isHovered ? 700 : 600,
                    textShadow: isHovered
                      ? "0 0 14px rgba(255,79,0,0.28)"
                      : "none",
                  }}
                >
                  {dept.dialLabel}
                </span>
                <span
                  className="font-mono-tech text-[9.5px] sm:text-[11px] font-bold tracking-[0.08em] leading-none transition-colors"
                  style={{ color: isHovered ? "#FF4F00" : "#27272a" }}
                >
                  {dept.code}
                </span>
              </>
            ) : (
              <>
                <span
                  className="font-mono-tech text-[9.5px] sm:text-[11px] font-bold tracking-[0.08em] leading-none transition-colors"
                  style={{ color: isHovered ? "#FF4F00" : "#27272a" }}
                >
                  {dept.code}
                </span>
                <span
                  className="font-sans leading-none transition-colors"
                  style={{
                    fontSize: `clamp(11px, 1.05vw, ${round2(labelPx)}px)`,
                    color: isHovered ? "#000000" : "#0f0f12",
                    fontWeight: isHovered ? 700 : 600,
                    textShadow: isHovered
                      ? "0 0 14px rgba(255,79,0,0.28)"
                      : "none",
                  }}
                >
                  {dept.dialLabel}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
