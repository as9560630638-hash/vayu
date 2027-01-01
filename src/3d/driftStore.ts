"use client";

/**
 * Drift store — single source of truth for the persistent 3D scene's
 * scroll-choreographed state. Written to by ScrollSection components,
 * read by the CameraDrift / CarRig / FX components inside the Canvas.
 *
 * Camera framing:
 *   sceneSide = 'right'  → car visually biased to right 40% of viewport
 *   sceneSide = 'left'   → car visually biased to left 40%
 * Flipped every time the active section index changes.
 *
 * Drift choreography (900ms, see spec):
 *   on side swap → driftAngle spikes to ±24°, sparkRate ×3, FOV 52→58→52
 *   then damps back to subtle ±3° cruising oscillation + FOV 52 + 1× sparks.
 */

import { create } from "zustand";

export type Side = "left" | "right";
export type Phase = "idle" | "drifting";

interface DriftState {
  activeSection: number;
  /** which 40% of the viewport the 3D is framed in */
  sceneSide: Side;
  phase: Phase;
  /** 0..1 drift progress, animates for 900ms on each swap */
  driftProgress: number;
  /** signed yaw target of the car in degrees */
  driftAngleDeg: number;
  /** FOV target for the camera */
  fovTarget: number;
  /** sparks multiplier (1 at cruise, 3 at peak drift) */
  sparkMultiplier: number;

  setActiveSection: (i: number) => void;
  tickDrift: (dt: number) => void;
}

/* Timing + magnitudes — single place to tune. */
const DRIFT_MS = 900;
const DRIFT_PEAK_DEG = 24;
const DRIFT_CRUISE_DEG = 3;
const FOV_BASE = 52;
const FOV_PEAK = 58;
const SPARK_PEAK = 3;

export const useDriftStore = create<DriftState>((set, get) => ({
  activeSection: 0,
  sceneSide: "right",
  phase: "idle",
  driftProgress: 0,
  driftAngleDeg: 0,
  fovTarget: FOV_BASE,
  sparkMultiplier: 1,

  setActiveSection: (i) => {
    const s = get();
    if (i === s.activeSection) return;
    /* ScrollSection puts content on LEFT when index is odd, RIGHT when
       even. The 3D belongs on the OPPOSITE side, always. */
    const contentIsLeft = i % 2 === 1;
    const nextSide: Side = contentIsLeft ? "right" : "left";
    /* Drift direction — drifting toward the side the car is landing on. */
    const sign = nextSide === "left" ? -1 : 1;
    set({
      activeSection: i,
      sceneSide: nextSide,
      phase: "drifting",
      driftProgress: 0,
      driftAngleDeg: sign * DRIFT_PEAK_DEG,
    });
  },

  tickDrift: (dt) => {
    const s = get();
    if (s.phase === "idle") {
      /* Cruising oscillation — slow ±3° sway so the car never looks dead. */
      const t = performance.now() * 0.001;
      set({
        driftAngleDeg: Math.sin(t * 0.8) * DRIFT_CRUISE_DEG,
        fovTarget: FOV_BASE,
        sparkMultiplier: 1,
      });
      return;
    }
    /* Drifting phase — advance progress toward 1 over DRIFT_MS. */
    const next = Math.min(1, s.driftProgress + (dt * 1000) / DRIFT_MS);
    /* FOV + sparks pulse: 0→1→0 over the window, peaks at mid-drift. */
    const pulse = Math.sin(next * Math.PI);
    const fov = FOV_BASE + (FOV_PEAK - FOV_BASE) * pulse;
    const sparks = 1 + (SPARK_PEAK - 1) * pulse;
    /* Drift angle eases from peak to cruising. */
    const sign = Math.sign(s.driftAngleDeg) || 1;
    const angle = sign * (DRIFT_PEAK_DEG * (1 - next) + DRIFT_CRUISE_DEG * next);
    if (next >= 1) {
      set({
        driftProgress: 1,
        phase: "idle",
        driftAngleDeg: 0,
        fovTarget: FOV_BASE,
        sparkMultiplier: 1,
      });
    } else {
      set({
        driftProgress: next,
        driftAngleDeg: angle,
        fovTarget: fov,
        sparkMultiplier: sparks,
      });
    }
  },
}));
