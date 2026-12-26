"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CSS3DRenderer, CSS3DObject } from "three/examples/jsm/renderers/CSS3DRenderer.js";
import {
  CircleDot, Gauge, Plus, Hexagon, Cog, Wind, Flame, Trophy,
  Layers, UserPlus, Circle, Clock,
} from "lucide-react";

/* ══════════════════════════════════════════════════════════════════════════
   Vayu Drifters — HELIX v5 (SPRING)

   Direct port of the swarm winner `vayu-helix-v5.html`, which follows the
   mathematically-verified pattern from `helix-v3.html` + helix-explainer.

   Architecture:
   · CSS3DRenderer stacked over WebGLRenderer, SHARED camera
   · Cards are CSS3DObject instances positioned on a true helical path in
     Three.js world coords. Added DIRECTLY to scene (no transform group).
   · Scroll drives totalAngle; totalLift = totalAngle · PITCH/(2π) · COUPLING.
     At COUPLING=1.0 beads appear stationary in height while only rotating —
     the screw-thread illusion. New cards enter one end as cards leave the other.
   · Per-bead seamless wrap when |wy| > H/2 via initY[i] ±= H
   · Vayu scene stays as it was: camera (0,0.55,4.5) FOV 28, car scaled
     2.625/maxDim, Vayu lights, floor, shadow blob, wordmark, scale(0.9)
     wrapper. Only the card system changed.
   ══════════════════════════════════════════════════════════════════════════ */

export type SpiralCardDef = {
  label: string;
  icon: keyof typeof ICONS;
  tagline?: string;
  href?: string;
  image?: string;
};

const ICONS = {
  Braking: CircleDot,
  Speed:   Gauge,
  Engine:  Plus,
  Chassis: Hexagon,
  Cog, Wind, Flame, Trophy, Layers, UserPlus, Circle, Clock,
} as const;

type Props = {
  modelUrl: string;
  cards: SpiralCardDef[];
  wordmarkTop: string;
  wordmarkPixel: string;
};

/* ─── Single-ring geometry — the user wants ONE ring, not stacked ───
   PITCH=0 → flat horizontal ring (no vertical spread, no stacked rings).
   REVS=1, BPR=11 → exactly one card per SPIRAL_CARDS entry.
   The screw-illusion coupling collapses to zero here (no lift needed), but
   the explainer's architecture still applies: cards live directly in scene,
   positions written each frame, per-bead wrap is a no-op when H=0. */
const HELIX_R        = 1.5;
const HELIX_PITCH    = 0;
const HELIX_BPR      = 11;
const HELIX_REVS     = 1;
const HELIX_TOTAL    = HELIX_BPR * HELIX_REVS;      // 11 cards, one per label
const HELIX_H        = Math.max(0.001, HELIX_PITCH * HELIX_REVS);  // guard /0
const COUPLING       = 1.0;
const CARD_SCALE_3D  = 0.0015;

/* ─── Scroll-jack tuning ─── */
const TOTAL_ROTATIONS   = 2.0;
const WHEEL_SENSITIVITY = 1400;

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef   = useRef<HTMLDivElement | null>(null);
  const canvasHostRef  = useRef<HTMLDivElement | null>(null);
  const cssHostRef     = useRef<HTMLDivElement | null>(null);
  const modelWrapRef   = useRef<THREE.Object3D | null>(null);
  const progressRef    = useRef(0);
  const rotationRef    = useRef(0);

  /* ─── Scroll-jack ─── */
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (window.scrollY > 4) return;
      const delta = e.deltaY;
      const next = progressRef.current + delta / WHEEL_SENSITIVITY;
      if (delta > 0 && progressRef.current >= 1) return;
      if (delta < 0 && progressRef.current <= 0) return;
      e.preventDefault();
      progressRef.current = Math.max(0, Math.min(1, next));
      rotationRef.current = progressRef.current * Math.PI * 2 * TOTAL_ROTATIONS;
    };

    let lastTouchY = 0;
    const onTouchStart = (e: TouchEvent) => { lastTouchY = e.touches[0].clientY; };
    const onTouchMove  = (e: TouchEvent) => {
      if (window.scrollY > 4) return;
      const y = e.touches[0].clientY;
      const delta = (lastTouchY - y) * 2.6;
      lastTouchY = y;
      const next = progressRef.current + delta / WHEEL_SENSITIVITY;
      if (delta > 0 && progressRef.current >= 1) return;
      if (delta < 0 && progressRef.current <= 0) return;
      e.preventDefault();
      progressRef.current = Math.max(0, Math.min(1, next));
      rotationRef.current = progressRef.current * Math.PI * 2 * TOTAL_ROTATIONS;
    };

    window.addEventListener("wheel",      onWheel,      { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove",  onTouchMove,  { passive: false });
    return () => {
      window.removeEventListener("wheel",      onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove",  onTouchMove);
    };
  }, []);

  /* ─── Three.js scene + spring helix ─── */
  useEffect(() => {
    const host    = canvasHostRef.current;
    const cssHost = cssHostRef.current;
    if (!host || !cssHost) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 100);
    camera.position.set(0, 0.55, 4.5);
    camera.lookAt(0, -0.15, 0);

    /* WebGL renderer — car/floor/shadow. alpha:true so page bg shows through */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    /* CSS3D renderer — cards as true 3D objects in the same scene */
    const css3d = new CSS3DRenderer();
    css3d.setSize(w, h);
    cssHost.innerHTML = "";
    cssHost.appendChild(css3d.domElement);

    /* Env + lights unchanged */
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* Floor unchanged */
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf2f0ea, roughness: 0.92, metalness: 0, envMapIntensity: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    scene.add(floor);

    /* Painted contact shadow unchanged */
    const blobCanvas = document.createElement("canvas");
    blobCanvas.width = blobCanvas.height = 512;
    const bctx = blobCanvas.getContext("2d")!;
    const grad = bctx.createRadialGradient(256, 256, 10, 256, 256, 240);
    grad.addColorStop(0,    "rgba(10,10,10,0.42)");
    grad.addColorStop(0.35, "rgba(10,10,10,0.22)");
    grad.addColorStop(0.7,  "rgba(10,10,10,0.07)");
    grad.addColorStop(1,    "rgba(10,10,10,0)");
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 512, 512);
    const blobTex = new THREE.CanvasTexture(blobCanvas);
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.4), blobMat);
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.545;
    scene.add(blob);

    /* GLB loader — car size/position UNCHANGED from Vayu baseline */
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return;
        const obj = gltf.scene;
        obj.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
          const apply = (m: THREE.MeshStandardMaterial) => {
            if (!m || !("isMeshStandardMaterial" in m) || !m.isMeshStandardMaterial) return;
            m.metalness = Math.min(1, (m.metalness ?? 0) + 0.5);
            m.roughness = Math.max(0.15, (m.roughness ?? 1) - 0.45);
            m.envMapIntensity = 1.5;
            m.needsUpdate = true;
          };
          if (Array.isArray(mat)) mat.forEach(apply); else apply(mat);
        });

        const box    = new THREE.Box3().setFromObject(obj);
        const size   = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale  = 2.625 / maxDim;
        obj.position.sub(center);
        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        wrap.position.y = -0.1 * size.y * scale;
        wrap.rotation.y = -Math.PI * 0.75;
        scene.add(wrap);
        modelWrapRef.current = wrap;
      },
    );

    /* ─── SPRING HELIX — V5 code, ported ───────────────────────────────── */
    // Beads live DIRECTLY in scene (no group — per the explainer).
    const initY: Float32Array = new Float32Array(HELIX_TOTAL);
    const beadObjs: CSS3DObject[] = [];

    for (let i = 0; i < HELIX_TOTAL; i++) {
      initY[i] = HELIX_PITCH * (i / HELIX_BPR) - HELIX_H / 2;
      const angle = 2 * Math.PI * (i / HELIX_BPR);

      const card = cards[i % cards.length];
      const el = document.createElement("div");
      el.innerHTML = cardMarkup(card);

      const obj = new CSS3DObject(el);
      obj.position.set(HELIX_R * Math.cos(angle), initY[i], HELIX_R * Math.sin(angle));
      obj.rotation.y = angle + Math.PI / 2;
      obj.scale.setScalar(CARD_SCALE_3D);
      scene.add(obj);
      beadObjs.push(obj);
    }

    const onResize = () => {
      const wR = host.clientWidth, hR = host.clientHeight;
      if (!wR || !hR) return;
      camera.aspect = wR / hR; camera.updateProjectionMatrix();
      renderer.setSize(wR, hR);
      css3d.setSize(wR, hR);
    };
    window.addEventListener("resize", onResize);

    /* ─── Loop — helix-v3.html coupling pattern ─── */
    let theta = 0;

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      // Smooth lerp toward target rotation so scroll feels fluid
      const targetTheta = rotationRef.current;
      theta += (targetTheta - theta) * 0.1;

      // Coupling: totalLift = θ · PITCH/(2π) · C
      const totalLift = theta * (HELIX_PITCH / (2 * Math.PI)) * COUPLING;

      for (let i = 0; i < HELIX_TOTAL; i++) {
        let wy = initY[i] + totalLift;
        // Per-bead wrap — no-op when PITCH=0 but kept for structure
        if (HELIX_PITCH > 0) {
          while (wy >  HELIX_H / 2) { initY[i] -= HELIX_H; wy -= HELIX_H; }
          while (wy < -HELIX_H / 2) { initY[i] += HELIX_H; wy += HELIX_H; }
        }
        const angle = 2 * Math.PI * (i / HELIX_BPR) + theta;
        const zWorld = HELIX_R * Math.sin(angle);
        beadObjs[i].position.set(HELIX_R * Math.cos(angle), wy, zWorld);
        // Billboard: always face camera so text is readable.
        beadObjs[i].lookAt(camera.position);

        // Depth cue: cards on the back half of the ring (sin(angle) < 0)
        // read as "behind the car" with dimmed opacity. Smooth interp
        // across the front↔back horizon so there's no popping.
        const el = beadObjs[i].element as HTMLElement;
        const t = (zWorld / HELIX_R + 1) * 0.5;   // 0 at back, 1 at front
        const opacity = 0.2 + 0.8 * t;              // 0.2 → 1.0
        el.style.opacity = String(opacity);
      }

      // Car counter-rotates so it appears to sit still while cards orbit.
      if (modelWrapRef.current) {
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 + theta;
      }

      renderer.render(scene, camera);
      css3d.render(scene, camera);
    };
    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      pmrem.dispose();
      renderer.dispose();
      host.innerHTML = "";
      cssHost.innerHTML = "";
    };
  }, [modelUrl, cards]);

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden vd-spiral-stage"
      style={{ height: "100vh", background: "transparent" }}
    >
      <div className="relative w-full h-full overflow-hidden">
        {/* ── Wordmark unchanged ── */}
        <div
          className="absolute left-0 right-0 flex justify-center pointer-events-none z-0"
          style={{ top: "9%" }}
        >
          <div style={{ position: "relative", display: "inline-block" }}>
            <div
              className="vd-wordmark-thin"
              style={{
                position: "absolute",
                left: 0,
                bottom: "calc(100% + 2px)",
                fontSize: "clamp(0.85rem,1.4vw,1.15rem)",
                whiteSpace: "nowrap",
              }}
            >
              {wordmarkTop}
              <span className="vd-pixel-dots" />
            </div>
            <div
              className="vd-wordmark-pixel"
              style={{ fontSize: "clamp(2.1rem,6.4vw,5rem)", lineHeight: 0.92 }}
            >
              {wordmarkPixel}
            </div>
          </div>
        </div>

        {/* ── Visual group — scaled as a unit, unchanged ── */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: "translateY(-4%) scale(0.9)",
            transformOrigin: "center center",
            zIndex: 1,
          }}
        >
          {/* WebGL canvas (car + floor + shadow) */}
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
            style={{ zIndex: 10 }}
          />
          {/* CSS3D layer above — cards orbit the car as a real 3D spring */}
          <div
            ref={cssHostRef}
            className="absolute inset-0 w-full h-full"
            aria-hidden
            style={{ zIndex: 20, pointerEvents: "none" }}
          />
        </div>
      </div>
    </section>
  );
}

/* Minimal frosted-glass card markup matching .vd-lg-card style.
   backface-visibility:hidden so cards on the far side of the ring do NOT
   render their mirrored backs — only the half facing the camera shows. */
function cardMarkup(card: SpiralCardDef): string {
  const label = escapeHtml(card.label);
  const tagline = card.tagline ? escapeHtml(card.tagline).replace(/\n/g, "<br/>") : "";
  return `
    <div style="
      width:160px;height:200px;padding:18px 14px;
      background:rgba(255,255,255,0.82);
      border:1px solid rgba(255,255,255,0.9);border-radius:22px;
      box-shadow:0 12px 36px rgba(10,10,10,0.14), inset 0 1px 0 rgba(255,255,255,0.8);
      backdrop-filter:blur(16px) saturate(1.7);
      -webkit-backdrop-filter:blur(16px) saturate(1.7);
      display:flex;flex-direction:column;align-items:center;justify-content:space-between;
      color:#1a1a1a;font-family:-apple-system,Segoe UI,Roboto,sans-serif;
      backface-visibility:hidden;-webkit-backface-visibility:hidden;">
      <div style="padding:5px 14px;background:rgba(255,255,255,0.95);border:0.5px solid rgba(10,10,10,0.06);border-radius:999px;font:600 15px/1 -apple-system;color:#1a1a1a;">
        ${label}
      </div>
      <div style="font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.5;color:rgba(10,10,10,0.6);text-align:center;text-transform:uppercase;letter-spacing:0.04em;">
        ${tagline}
      </div>
    </div>
  `;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
