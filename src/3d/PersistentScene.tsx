"use client";

/**
 * PersistentScene — persistent, scroll-independent BIC scene mounted once
 * in RootLayout. Uses your actual runner HTML (served from
 * /public/bic-runner.html) via a fixed-position <iframe>, so the scene
 * never remounts and continues running at its own frame rate.
 *
 * Two visual modes, picked by the current pathname:
 *   •  "/"            → iframe takes HALF the viewport, slides to the
 *                       opposite side of the active content panel
 *   •  "/experience"  → iframe fills the WHOLE viewport, and the camera
 *                       bias is pushed into the runner via postMessage so
 *                       the car shifts across the scene instead
 *
 * The runner listens for:
 *   { type: 'side',   side: 'left' | 'right' | null }
 *   { type: 'drift',  angleDeg: Number }
 *   { type: 'sparks', multiplier: Number }
 *   { type: 'fov',    target: Number }
 */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useDriftStore } from "./driftStore";

const RUNNER_SRC = "/bic-runner.html?embed=1";
const SCENE_WIDTH_PCT = 50;

/** Fade in once scrolled past 60% of hero height. */
function useSceneOpacity() {
  const [opacity, setOpacity] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = window.innerHeight || 900;
      const t = Math.max(0, Math.min(1, (window.scrollY - h * 0.6) / (h * 0.4)));
      setOpacity(t);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return opacity;
}

/** Nearest-centre wins. A single scroll listener for the whole page that
 *  picks which registered ScrollSection is closest to the viewport centre
 *  and writes it into the drift store. */
function useActiveSectionTracker() {
  const setActive = useDriftStore((s) => s.setActiveSection);
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-section-idx]"));
      if (!panels.length) return;
      const vmid = window.scrollY + window.innerHeight * 0.5;
      let bestIdx = 0, bestDist = Infinity;
      for (const p of panels) {
        const r = p.getBoundingClientRect();
        const centre = window.scrollY + r.top + r.height / 2;
        const d = Math.abs(centre - vmid);
        if (d < bestDist) { bestDist = d; bestIdx = Number(p.dataset.sectionIdx); }
      }
      setActive(bestIdx);
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(run);
    };
    run();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [setActive]);
}

/** Push drift-store state into the runner iframe. */
function useIframePostMessage(ref: React.RefObject<HTMLIFrameElement | null>, enabled: boolean) {
  const sceneSide = useDriftStore((s) => s.sceneSide);
  const driftAngleDeg = useDriftStore((s) => s.driftAngleDeg);
  const fovTarget = useDriftStore((s) => s.fovTarget);
  const sparkMul = useDriftStore((s) => s.sparkMultiplier);

  useEffect(() => {
    if (!enabled) return;
    const w = ref.current?.contentWindow;
    if (!w) return;
    w.postMessage({ type: "side", side: sceneSide }, "*");
  }, [enabled, sceneSide, ref]);

  useEffect(() => {
    if (!enabled) return;
    const w = ref.current?.contentWindow;
    if (!w) return;
    w.postMessage({ type: "drift", angleDeg: driftAngleDeg }, "*");
    w.postMessage({ type: "sparks", multiplier: sparkMul }, "*");
    w.postMessage({ type: "fov", target: fovTarget }, "*");
  }, [enabled, driftAngleDeg, fovTarget, sparkMul, ref]);
}

const emptySubscribe = () => () => {};

export default function PersistentScene() {
  const pathname = usePathname();
  const opacity = useSceneOpacity();
  const sceneSide = useDriftStore((s) => s.sceneSide);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useActiveSectionTracker();

  /* Half-width side runner retired on /; only keep /experience full-viewport camera mode if directly visited. */
  const mode: "half" | "camera" | "hidden" =
    pathname === "/experience" ? "camera" : "hidden";

  /* Only post camera-bias messages when in that mode (half-mode shifts
     the iframe itself). */
  useIframePostMessage(frameRef, mode === "camera");

  if (!mounted || mode === "hidden") return null;

  if (mode === "camera") {
    /* Full-viewport iframe, car position shifts via message bus. */
    return (
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          opacity,
          transition: "opacity 0.3s ease",
        }}
      >
        <iframe
          ref={frameRef}
          src={RUNNER_SRC}
          title="BIC racing scene"
          style={{ width: "100%", height: "100%", border: "none", display: "block" }}
        />
      </div>
    );
  }

  /* HALF mode. Iframe takes SCENE_WIDTH_PCT of viewport and slides left/right.
     Interior edge is feathered with a CSS mask so there is no hard rectangle. */
  const left = sceneSide === "left" ? "0%" : `${100 - SCENE_WIDTH_PCT}%`;
  const maskImage =
    sceneSide === "left"
      ? "linear-gradient(90deg, black 0%, black 65%, transparent 100%)"
      : "linear-gradient(270deg, black 0%, black 65%, transparent 100%)";
  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        top: 0,
        left,
        width: `${SCENE_WIDTH_PCT}%`,
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
        opacity,
        transition: "opacity 0.25s ease, left 0.6s cubic-bezier(.4,0,.2,1)",
        overflow: "hidden",
        WebkitMaskImage: maskImage,
        maskImage,
      }}
    >
      <iframe
        ref={frameRef}
        src={RUNNER_SRC}
        title="BIC racing scene"
        style={{ width: "100%", height: "100%", border: "none", display: "block" }}
      />
    </div>
  );
}
