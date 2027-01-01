"use client";

import { useEffect, useRef, useState } from "react";
import { Award, ChevronDown, Compass, Eye, Trophy } from "lucide-react";

type AchievementItem = {
  title: string;
  recipient?: string;
  reward: string;
};

type StopDef = {
  id: string;
  pillLabel: string;
  yearTag: string;
  title: string;
  detail: string;
  subline?: string;
  t: number; // Position ratio [0..1] along the full 3871x756 stitched Concept C centerline
  nodePos: { x: number; y: number };
  elbowPos: { x: number; y: number };
  stemTip: { x: number; y: number };
  cardPos: { x: number; y: number };
  align: "right" | "left" | "center";
  anchorTop?: boolean;
  achievements?: AchievementItem[];
};

const TRACK_W = 3871;
const TRACK_H = 756;

// Exact continuous centerline extracted across the 3-segment stitched horizontal track (3871 x 756)
const TRACK_PATH =
  "M 0.0,287.0 L 19.0,287.0 L 36.0,287.0 L 52.0,287.0 L 68.0,287.0 L 84.0,287.2 L 100.0,288.1 " +
  "L 115.9,290.0 L 131.7,293.2 L 147.2,297.7 L 162.3,303.0 L 177.0,309.8 L 191.0,317.7 L 204.3,326.8 " +
  "L 216.8,337.1 L 228.7,348.1 L 239.7,359.9 L 250.3,371.9 L 261.3,383.6 L 271.9,395.6 L 282.4,407.7 " +
  "L 293.3,419.4 L 304.2,431.1 L 315.5,442.5 L 327.9,452.9 L 341.0,462.4 L 354.8,470.8 L 369.0,478.5 " +
  "L 383.7,485.0 L 399.1,489.9 L 414.8,493.9 L 430.8,496.2 L 446.9,497.2 L 463.0,497.0 L 479.1,495.5 " +
  "L 494.9,492.9 L 510.5,488.5 L 525.6,483.0 L 540.5,476.8 L 554.8,469.5 L 568.5,461.0 L 581.6,451.8 " +
  "L 594.2,441.9 L 606.4,431.4 L 618.2,420.6 L 629.6,409.3 L 640.7,397.8 L 651.7,386.1 L 662.6,374.4 " +
  "L 673.5,362.7 L 684.5,351.1 L 695.6,339.6 L 706.9,328.3 L 718.5,317.2 L 730.0,306.1 L 742.5,296.0 " +
  "L 755.7,286.8 L 769.4,278.2 L 783.8,270.8 L 798.6,264.2 L 813.8,259.0 L 829.4,254.9 L 845.2,251.8 " +
  "L 861.3,250.4 L 877.4,250.2 L 893.5,251.6 L 909.4,254.3 L 925.1,258.1 L 940.4,263.2 L 955.2,269.5 " +
  "L 969.5,277.0 L 983.1,285.7 L 996.3,295.0 L 1008.7,305.2 L 1020.5,316.3 L 1031.8,327.6 L 1042.8,339.3 " +
  "L 1053.6,351.1 L 1064.3,363.0 L 1075.2,374.8 L 1086.2,386.4 L 1097.5,397.7 L 1109.5,408.4 L 1122.0,418.4 " +
  "L 1135.2,427.4 L 1149.2,435.5 L 1163.6,442.5 L 1178.6,448.3 L 1194.0,453.0 L 1209.7,456.6 L 1225.6,459.0 " +
  "L 1241.6,460.4 L 1257.6,461.2 L 1273.6,461.4 L 1289.7,461.1 L 1305.7,461.1 L 1321.7,461.3 L 1337.7,461.2 " +
  "L 1353.7,461.0 L 1369.8,461.1 L 1385.8,461.1 L 1401.8,460.2 L 1417.7,458.0 L 1433.4,454.7 L 1448.9,450.6 " +
  "L 1464.1,445.4 L 1478.9,439.0 L 1493.2,431.7 L 1506.9,423.3 L 1519.9,413.9 L 1532.3,403.5 L 1544.0,392.5 " +
  "L 1555.3,381.1 L 1566.2,369.4 L 1577.0,357.5 L 1587.7,345.6 L 1598.4,333.8 L 1609.4,322.2 L 1620.7,310.8 " +
  "L 1632.6,300.1 L 1645.3,290.1 L 1658.4,280.8 L 1672.2,272.6 L 1686.7,265.5 L 1701.8,259.8 L 1717.3,255.4 " +
  "L 1733.1,252.2 L 1749.1,250.6 L 1765.2,250.4 L 1781.3,251.3 L 1797.2,253.8 L 1812.9,257.7 L 1828.1,263.0 " +
  "L 1842.9,269.4 L 1857.1,277.1 L 1870.6,285.9 L 1883.7,295.3 L 1895.9,305.9 L 1907.5,317.1 L 1918.9,328.3 " +
  "L 1930.0,339.9 L 1940.6,351.9 L 1951.2,363.9 L 1961.9,375.9 L 1972.5,387.8 L 1983.4,399.6 L 1994.6,411.0 " +
  "L 2006.0,422.2 L 2017.7,433.2 L 2029.8,443.6 L 2042.5,453.4 L 2055.9,462.3 L 2069.8,470.4 L 2084.2,477.4 " +
  "L 2099.0,483.6 L 2114.2,488.9 L 2129.8,492.9 L 2145.6,495.8 L 2161.6,497.3 L 2177.7,497.8 L 2193.8,497.1 " +
  "L 2209.8,495.1 L 2225.6,492.1 L 2241.1,488.1 L 2256.4,483.0 L 2271.2,476.9 L 2285.6,469.7 L 2299.5,461.7 " +
  "L 2313.0,453.1 L 2326.3,444.2 L 2339.5,435.1 L 2352.8,426.1 L 2366.2,417.4 L 2380.0,409.3 L 2394.2,401.9 " +
  "L 2408.9,395.4 L 2424.0,389.9 L 2439.4,385.4 L 2455.2,382.0 L 2471.1,379.8 L 2487.1,378.4 L 2503.1,377.7 " +
  "L 2519.1,377.4 L 2535.1,377.5 L 2551.1,377.8 L 2567.1,378.0 L 2583.1,378.2 L 2599.1,378.3 L 2615.1,378.1 " +
  "L 2631.1,377.9 L 2647.2,377.9 L 2663.2,378.1 L 2679.2,377.6 L 2695.1,376.0 L 2711.0,373.5 L 2726.7,370.2 " +
  "L 2742.2,366.0 L 2757.3,360.7 L 2772.1,354.4 L 2786.5,347.3 L 2800.4,339.4 L 2813.9,330.6 L 2826.8,321.0 " +
  "L 2839.2,310.9 L 2851.3,300.3 L 2863.0,289.3 L 2874.5,278.2 L 2886.0,267.1 L 2897.5,256.0 L 2909.2,245.1 " +
  "L 2921.2,234.5 L 2933.4,224.2 L 2946.2,214.5 L 2959.7,205.7 L 2973.4,197.2 L 2987.7,189.9 L 3002.4,183.4 " +
  "L 3017.5,177.8 L 3033.0,173.5 L 3048.7,170.1 L 3064.6,167.8 L 3080.6,166.5 L 3096.7,166.3 L 3112.7,167.1 " +
  "L 3128.6,168.9 L 3144.5,171.7 L 3160.0,176.0 L 3175.2,181.3 L 3190.2,187.1 L 3204.8,194.1 L 3218.9,201.8 " +
  "L 3232.8,209.8 L 3246.2,218.6 L 3259.4,227.7 L 3272.6,236.8 L 3285.9,245.6 L 3299.4,254.1 L 3313.3,262.1 " +
  "L 3327.7,269.2 L 3342.4,275.6 L 3357.5,281.1 L 3372.8,285.8 L 3388.4,289.6 L 3404.2,292.4 L 3420.2,294.4 " +
  "L 3436.1,295.6 L 3452.2,296.3 L 3468.2,296.6 L 3484.2,296.6 L 3500.2,296.6 L 3516.2,296.6 L 3532.2,296.6 " +
  "L 3548.2,296.6 L 3564.2,296.6 L 3580.2,296.6 L 3596.2,296.6 L 3612.2,296.6 L 3628.2,296.6 L 3644.2,296.5 " +
  "L 3660.3,296.5 L 3676.3,296.4 L 3692.3,296.4 L 3708.3,296.5 L 3724.3,296.8 L 3740.3,296.8 L 3756.3,296.6 " +
  "L 3772.3,296.6 L 3788.3,296.6 L 3804.3,296.6 L 3820.3,296.6 L 3836.3,296.6 L 3852.3,296.6 L 3871.0,296.6";

const STOPS: StopDef[] = [
  {
    id: "founded-2024",
    pillLabel: "2024",
    yearTag: "2024",
    title: "Team Founded",
    detail: "Baseline research phase — Team VayuDrifters established at VIT Bhopal University",
    t: 0.11,
    nodePos: { x: 407.7, y: 492.1 },
    elbowPos: { x: 448, y: 376 },
    stemTip: { x: 472, y: 376 },
    cardPos: { x: 472, y: 330 },
    align: "center",
  },
  {
    id: "cv-built-2025",
    pillLabel: "2025 · Build",
    yearTag: "2025 · BUILD",
    title: "First CV Go-Kart Built",
    detail: "First combustion go-kart chassis & powertrain fabricated in-house",
    t: 0.29,
    nodePos: { x: 1067.4, y: 366.4 },
    elbowPos: { x: 1135, y: 282 },
    stemTip: { x: 1170, y: 282 },
    cardPos: { x: 1170, y: 282 },
    align: "right",
  },
  {
    id: "cv-ikr-2025",
    pillLabel: "2025 · IKR",
    yearTag: "2025 · TRACK",
    title: "CV Go-Kart Ready & IKR Participation",
    detail: "Full track readiness validation and maiden Indian Karting Race entry",
    t: 0.48,
    nodePos: { x: 1794.4, y: 253.4 },
    elbowPos: { x: 1858, y: 162 },
    stemTip: { x: 1894, y: 162 },
    cardPos: { x: 1894, y: 162 },
    align: "right",
  },
  {
    id: "ikr-2026",
    pillLabel: "2026",
    yearTag: "2026 · IKR 2026",
    title: "CV Go-Kart at IKR 2026",
    detail: "Team VayuDrifters, VIT Bhopal · 8th–12th October 2026",
    t: 0.66,
    nodePos: { x: 2465.3, y: 380.6 },
    elbowPos: { x: 2520, y: 446 },
    stemTip: { x: 2562, y: 446 },
    cardPos: { x: 2562, y: 430 },
    align: "right",
    anchorTop: true,
    achievements: [
      {
        title: "Best Woman Participant Award",
        recipient: "RIYA VERMA",
        reward: "₹5,000 (Cheque & Trophy)",
      },
      {
        title: "ISIE Future Award",
        reward: "₹5,000 (Cheque)",
      },
      {
        title: "Runner-Up — Cost & Manufacturing Award",
        reward: "Trophy",
      },
    ],
  },
  {
    id: "ev-cv-2027",
    pillLabel: "2027",
    yearTag: "2027",
    title: "EV Go-Kart R&D & CV Refinements",
    detail: "EV go-kart research & development alongside refinements in the CV go-kart",
    t: 0.875,
    nodePos: { x: 3327.7, y: 269.2 },
    elbowPos: { x: 3272, y: 475 },
    stemTip: { x: 3240, y: 475 },
    cardPos: { x: 3240, y: 475 },
    align: "left",
  },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export default function TimelineTrackSection() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<HTMLDivElement | null>(null);
  const trackPathRef = useRef<SVGPathElement | null>(null);
  const progressPathRef = useRef<SVGPathElement | null>(null);
  const kartRef = useRef<HTMLDivElement | null>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [followZoom, setFollowZoom] = useState(true);
  const [ikrDropOpen, setIkrDropOpen] = useState(false);
  // Height-based 5.12:1 canvas so road thickness stays large, tactile, and pans smoothly across all 3,871px
  const [stageDims, setStageDims] = useState({ w: 2860, h: 558, boxW: 1366, boxH: 560 });

  const followZoomRef = useRef(followZoom);
  const activeIdxRef = useRef(activeIdx);
  const stageDimsRef = useRef(stageDims);

  useEffect(() => {
    followZoomRef.current = followZoom;
  }, [followZoom]);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
  }, [activeIdx]);

  useEffect(() => {
    stageDimsRef.current = stageDims;
  }, [stageDims]);

  useEffect(() => {
    const el = stageBoxRef.current;
    if (!el) return;

    const updateSize = () => {
      const boxW = Math.max(320, el.clientWidth);
      const boxH = Math.max(240, el.clientHeight);
      // Scale height proportionally so the road fills ~84% of viewport height comfortably while panning horizontally across 3,871px
      const targetH = Math.min(boxH * 0.94, 650);
      const fitH = targetH / TRACK_H;
      setStageDims({
        w: Math.round(TRACK_W * fitH),
        h: Math.round(TRACK_H * fitH),
        boxW,
        boxH,
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener("resize", updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  // Scroll-linked kart steering along exact 3,871px centerline + smooth horizontal camera tracking
  useEffect(() => {
    let targetP = 0.04;
    let currentP = 0.04;
    let camX = 0;
    let camY = 0;
    let camScale = 1.06;
    let lastTs = 0;
    let rafId = 0;

    const computeScrollProgress = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const stickyH = Math.max(400, window.innerHeight - 68);
      const maxScroll = Math.max(1, runway.offsetHeight - stickyH);
      const scrolled = clamp(68 - rect.top, 0, maxScroll);
      const raw = clamp(scrolled / maxScroll, 0, 1);
      // Drive from left entry (0.04) all the way past the checkered finish (0.935)
      targetP = 0.04 + raw * 0.895;
    };

    const tick = (now: number = performance.now()) => {
      rafId = requestAnimationFrame(tick);
      const dt = lastTs ? Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;
      const pAlpha = 1 - Math.exp(-8.5 * dt);
      const camAlpha = 1 - Math.exp(-6.5 * dt);
      currentP += (targetP - currentP) * pAlpha;

      const pathEl = trackPathRef.current;
      const progEl = progressPathRef.current;
      const kartEl = kartRef.current;
      const camEl = cameraRef.current;
      if (!pathEl || !kartEl || !camEl) return;

      const total = pathEl.getTotalLength();
      const curLen = clamp(currentP, 0.015, 0.985) * total;
      const pt = pathEl.getPointAtLength(curLen);
      const pAhead = pathEl.getPointAtLength(Math.min(total, curLen + 5));
      const pBehind = pathEl.getPointAtLength(Math.max(0, curLen - 5));
      const tangentDeg = (Math.atan2(pAhead.y - pBehind.y, pAhead.x - pBehind.x) * 180) / Math.PI;

      kartEl.style.left = `${((pt.x / TRACK_W) * 100).toFixed(3)}%`;
      kartEl.style.top = `${((pt.y / TRACK_H) * 100).toFixed(3)}%`;
      kartEl.style.transform = `translate(-50%, -50%) rotate(${(tangentDeg + 90).toFixed(2)}deg)`;

      if (progEl) {
        progEl.style.strokeDasharray = `${total}`;
        progEl.style.strokeDashoffset = `${Math.max(0, total - curLen)}`;
      }

      let nextIdx = 0;
      let bestDist = Infinity;
      STOPS.forEach((s, idx) => {
        const d = Math.abs(currentP - s.t);
        if (d < bestDist) {
          bestDist = d;
          nextIdx = idx;
        }
      });
      if (nextIdx !== activeIdxRef.current) {
        activeIdxRef.current = nextIdx;
        setActiveIdx(nextIdx);
      }

      const focusStop = STOPS[nextIdx];
      const { w: renderedW, h: renderedH, boxW, boxH } = stageDimsRef.current;

      // Focus camera centers smoothly on kart + active pill; Overview scales whole 3871px road to fit viewport
      const pillVisualX =
        focusStop.align === "right"
          ? focusStop.cardPos.x + 150
          : focusStop.align === "left"
          ? focusStop.cardPos.x - 150
          : focusStop.cardPos.x;
      const focusMidX = lerp(pt.x, (focusStop.nodePos.x + pillVisualX) * 0.5, 0.45);
      const focusMidY = lerp(pt.y, (focusStop.nodePos.y + focusStop.cardPos.y) * 0.5, 0.42);

      const proximity = clamp(1 - Math.abs(currentP - focusStop.t) / 0.14, 0, 1);
      const overviewFit = clamp((boxW * 0.96) / Math.max(1, renderedW), 0.28, 0.92);
      const goalScale = followZoomRef.current ? 1.04 + proximity * 0.08 : overviewFit;

      const maxPanX = Math.max(0, (renderedW * goalScale - boxW) * 0.5);
      const maxPanY = Math.max(0, (renderedH * goalScale - boxH * 0.95) * 0.5);

      const targetCamX = followZoomRef.current
        ? clamp(-(focusMidX / TRACK_W - 0.5) * renderedW * goalScale, -maxPanX, maxPanX)
        : 0;
      const targetCamY = followZoomRef.current
        ? clamp(-(focusMidY / TRACK_H - 0.5) * renderedH * goalScale, -maxPanY, maxPanY)
        : 0;

      camScale += (goalScale - camScale) * camAlpha;
      camX += (targetCamX - camX) * camAlpha;
      camY += (targetCamY - camY) * camAlpha;

      camEl.style.transform = `translate3d(${camX.toFixed(1)}px, ${camY.toFixed(1)}px, 0) scale(${camScale.toFixed(4)})`;
    };

    computeScrollProgress();
    window.addEventListener("scroll", computeScrollProgress, { passive: true });
    window.addEventListener("resize", computeScrollProgress);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", computeScrollProgress);
      window.removeEventListener("resize", computeScrollProgress);
    };
  }, []);

  const jumpToStop = (idx: number) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const stop = STOPS[idx];
    const normalized = clamp((stop.t - 0.04) / 0.895, 0, 1);
    const topAbs = window.scrollY + runway.getBoundingClientRect().top;
    const stickyH = Math.max(400, window.innerHeight - 68);
    const maxScroll = Math.max(1, runway.offsetHeight - stickyH);
    window.scrollTo({
      top: topAbs - 68 + normalized * maxScroll,
      behavior: "smooth",
    });
  };

  return (
    <section
      id="achievements"
      data-section-idx={5}
      className="relative"
      style={{
        zIndex: 10,
        backgroundColor: "#f8f5ec",
        borderTop: "1px solid var(--line)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <div id="timeline" className="relative" ref={runwayRef} style={{ height: "420vh" }}>
        <div
          className="sticky top-[68px] h-[calc(100vh-68px)] min-h-[540px] w-full flex flex-col justify-between overflow-clip"
          style={{ backgroundColor: "#f8f5ec" }}
        >
          {/* Minimal header */}
          <div className="relative z-30 px-4 md:pl-22 md:pr-8 pt-4 pb-1 flex items-center justify-between gap-3 pointer-events-none">
            <div className="pointer-events-auto flex items-baseline gap-3">
              <span className="vd-eyebrow">02 — Timeline &amp; IKR 2026</span>
              <span className="font-mono-tech text-[10px] uppercase tracking-widest text-zinc-500 hidden sm:inline">
                Scroll to drive
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <div
                className="inline-flex items-center p-0.5 rounded-full gap-0.5"
                style={{
                  background: "rgba(255,255,255,0.88)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(10,10,10,0.08)",
                }}
              >
                {STOPS.map((s, idx) => {
                  const isAct = idx === activeIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => jumpToStop(idx)}
                      className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer"
                      style={{
                        background: isAct ? "#FF4F00" : "transparent",
                        color: isAct ? "#ffffff" : "#52525b",
                      }}
                    >
                      {s.pillLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setFollowZoom((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium transition-colors cursor-pointer"
                style={{
                  background: followZoom ? "#0a0a0a" : "rgba(255,255,255,0.88)",
                  color: followZoom ? "#ffffff" : "#52525b",
                  border: "1px solid rgba(10,10,10,0.08)",
                }}
                title="Toggle zoomed close-up vs full 3,871px road overview"
              >
                {followZoom ? <Compass className="w-3 h-3 text-[#FF4F00]" /> : <Eye className="w-3 h-3" />}
                <span className="hidden sm:inline">{followZoom ? "Focus" : "Overview"}</span>
              </button>
            </div>
          </div>

          {/* Center camera panning smoothly across 3,871px long winding circuit */}
          <div
            ref={stageBoxRef}
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-clip"
          >
            <div
              ref={cameraRef}
              className="relative origin-center will-change-transform shrink-0"
              style={{ width: stageDims.w, height: stageDims.h }}
            >
              {/* Long stitched zero-grid Concept C road image (3871 x 756) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/timeline/track-road-long.jpg"
                alt="Vayu Drifters long winding motorsport timeline road"
                className="w-full h-full block select-none"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, black 3%, black 97%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, black 3%, black 97%, transparent 100%)",
                }}
              />

              {/* Aligned full-length SVG centerline, progression trace, and active waypoint beacon */}
              <svg
                viewBox={`0 0 ${TRACK_W} ${TRACK_H}`}
                className="pointer-events-none absolute inset-0 w-full h-full select-none"
                aria-hidden
              >
                <defs>
                  <filter id="vd-dot-glow-long" x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <path ref={trackPathRef} d={TRACK_PATH} fill="none" stroke="none" />

                <path
                  ref={progressPathRef}
                  d={TRACK_PATH}
                  fill="none"
                  stroke="#FF4F00"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />

                {STOPS.map((s, idx) => {
                  const isAct = idx === activeIdx;
                  return (
                    <g
                      key={`stem-${s.id}`}
                      style={{
                        opacity: isAct ? 1 : 0,
                        transition: "opacity 0.35s ease",
                      }}
                    >
                      <polyline
                        points={`${s.nodePos.x},${s.nodePos.y} ${s.elbowPos.x},${s.elbowPos.y} ${s.stemTip.x},${s.stemTip.y}`}
                        fill="none"
                        stroke="#FF4F00"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={s.nodePos.x}
                        cy={s.nodePos.y}
                        r="16"
                        fill="rgba(255,79,0,0.28)"
                        filter="url(#vd-dot-glow-long)"
                      />
                      <circle
                        cx={s.nodePos.x}
                        cy={s.nodePos.y}
                        r="7.5"
                        fill="#FF4F00"
                        stroke="#ffffff"
                        strokeWidth="2.6"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Overhead white go-kart sprite aligned onto centerline (2.1% of 3871px = exact lane scale) */}
              <div
                ref={kartRef}
                aria-hidden
                className="pointer-events-none absolute z-30 will-change-transform"
                style={{
                  left: "3%",
                  top: "38%",
                  width: "2.1%",
                  transform: "translate(-50%, -50%) rotate(90deg)",
                  filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.46))",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/timeline/topdown-kart-white.png" alt="" className="w-full h-auto block select-none" />
              </div>

              {/* Single achievement pill revealed cleanly at active stop */}
              {STOPS.map((s, idx) => {
                const isAct = idx === activeIdx;
                const leftPct = (s.cardPos.x / TRACK_W) * 100;
                const topPct = (s.cardPos.y / TRACK_H) * 100;
                const hasDropbox = Boolean(s.achievements && s.achievements.length > 0);
                const originXform = s.anchorTop
                  ? "translate(0, 0)"
                  : s.align === "right"
                  ? "translate(0, -50%)"
                  : s.align === "left"
                  ? "translate(-100%, -50%)"
                  : "translate(-50%, -100%)";

                return (
                  <div
                    key={s.id}
                    aria-hidden={!isAct}
                    className="absolute z-20 transition-all duration-400"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: hasDropbox ? "340px" : "275px",
                      transform: `${originXform} scale(${isAct ? 1 : 0.94}) translateY(${isAct ? "0px" : "6px"})`,
                      opacity: isAct ? 1 : 0,
                      pointerEvents: isAct ? "auto" : "none",
                    }}
                  >
                    <div
                      className="rounded-xl px-4 py-3"
                      style={{
                        background: "rgba(255,255,255,0.97)",
                        backdropFilter: "blur(14px)",
                        border: "1px solid rgba(10,10,10,0.09)",
                        boxShadow: "0 12px 30px rgba(10,10,10,0.09), 0 2px 6px rgba(255,79,0,0.08)",
                      }}
                    >
                      <div className="flex items-center gap-1.5 font-mono-tech text-[10px] font-bold tracking-[0.11em] uppercase">
                        <span style={{ color: "#FF4F00" }}>{s.yearTag}</span>
                        {hasDropbox ? (
                          <Trophy className="w-3 h-3 text-[#FF4F00]" />
                        ) : (
                          <Award className="w-3 h-3 text-zinc-400" />
                        )}
                      </div>
                      <div className="text-[13px] font-bold leading-snug text-[#0a0a0a] mt-0.5">
                        {s.title}
                      </div>
                      <div className="text-[11px] font-medium text-[#52525b] leading-snug mt-0.5">
                        {s.detail}
                      </div>

                      {hasDropbox && s.achievements && (
                        <div className="mt-2.5 pt-2 border-t border-black/[0.08]">
                          <button
                            type="button"
                            data-role="ikr-dropbox-toggle"
                            aria-expanded={ikrDropOpen}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setIkrDropOpen((v) => !v);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer"
                            style={{
                              background: ikrDropOpen ? "rgba(255,79,0,0.12)" : "#f5f3ed",
                              color: "#0a0a0a",
                              border: ikrDropOpen
                                ? "1px solid rgba(255,79,0,0.3)"
                                : "1px solid rgba(10,10,10,0.08)",
                            }}
                          >
                            <span className="flex items-center gap-1.5">
                              <Trophy className="w-3 h-3 text-[#FF4F00]" />
                              <span>2026 Achievements ({s.achievements.length})</span>
                            </span>
                            <ChevronDown
                              className="w-3.5 h-3.5 text-[#FF4F00] transition-transform duration-300"
                              style={{ transform: ikrDropOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                            />
                          </button>

                          <div
                            className="grid transition-all duration-300 ease-out"
                            style={{
                              gridTemplateRows: ikrDropOpen ? "1fr" : "0fr",
                              opacity: ikrDropOpen ? 1 : 0,
                            }}
                          >
                            <div className="overflow-hidden">
                              <div className="pt-1.5 space-y-1">
                                {s.achievements.map((ach) => (
                                  <div
                                    key={ach.title}
                                    className="rounded-lg px-2.5 py-1"
                                    style={{
                                      background: "#faf9f5",
                                      border: "1px solid rgba(10,10,10,0.06)",
                                    }}
                                  >
                                    <div className="text-[10px] font-bold text-[#0a0a0a] leading-snug">
                                      {ach.title}
                                      {ach.recipient ? ` — ${ach.recipient}` : ""}
                                    </div>
                                    <div className="font-mono-tech text-[9px] font-semibold text-[#FF4F00] leading-tight">
                                      {ach.reward}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quiet progress indicator dots */}
          <div className="relative z-30 pb-4 pt-1 flex items-center justify-center gap-2 pointer-events-none">
            {STOPS.map((s, idx) => {
              const isAct = idx === activeIdx;
              return (
                <button
                  key={`dot-${s.id}`}
                  type="button"
                  onClick={() => jumpToStop(idx)}
                  aria-label={`Jump to ${s.pillLabel}`}
                  className="pointer-events-auto h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                  style={{
                    width: isAct ? 24 : 6,
                    background: isAct ? "#FF4F00" : "rgba(10,10,10,0.18)",
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
