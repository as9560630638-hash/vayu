"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CircleDot, Gauge, Plus, Hexagon, Cog, Wind, Flame, Trophy,
  Layers, UserPlus, Circle, Clock,
} from "lucide-react";

/* ══════════════════════════════════════════════════════════════════════════
   Vayu Drifters — HELIX V3 (Pure CSS 3D, pixel-space geometry)

   APPROACH:
   • The car renders via WebGL at the viewport center (unchanged from V1).
   • Cards live entirely in CSS 3D space, orbiting the car on a horizontal
     ring whose radius (RING_RADIUS_PX) is comfortably outside the car's
     ~500-600px silhouette, so they never overlap the body.
   • No Three.js projection, no CSS3DRenderer. Each card is an absolutely
     positioned div transformed by:
       translate(-50%,-50%)
       translate3d(R·cosθ px, verticalStep px, R·sinθ px)
       rotateY((π/2 − θ) rad)        // billboard toward outward radial
   • The parent stage uses `perspective: 1400px` + `transform-style:
     preserve-3d` so the 3D transforms actually compose with depth.
   • Visibility gated by ANGULAR DISTANCE from front-center (±75°).
     Outside that arc → visibility:hidden. Inside → quadratic fade.
   • JS Y-fade when a card climbs into the wordmark zone (py < 22% of
     viewport height).
   • Scroll-jacked wheel/touch rotates the ring around Y.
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

/* ─── CSS-3D helix geometry (pixel space) ──────────────────────────────── */
const RING_RADIUS_PX   = 540;    // comfortably outside the car (~500-600px wide)
const HELIX_PITCH      = 18;     // vertical step per card index
const INITIAL_OFFSET   = -Math.PI / 2; // start so card 0 faces viewer
const VISIBLE_ARC      = (75 * Math.PI) / 180; // ±75° from front center
const PERSPECTIVE_PX   = 1400;
const TOTAL_ROTATIONS  = 1.4;
const WHEEL_SENSITIVITY = 1400;

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef  = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stageRef      = useRef<HTMLDivElement | null>(null);
  const ringRef       = useRef<HTMLDivElement | null>(null);
  const cardRefs      = useRef<Array<HTMLDivElement | HTMLAnchorElement | null>>([]);
  const modelWrapRef  = useRef<THREE.Object3D | null>(null);
  const hostSizeRef   = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const progressRef   = useRef(0);
  const rotationRef   = useRef(0);

  /* ─── Scroll handlers ─────────────────────────────────────────────── */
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

  /* ─── Three.js scene (unchanged from V1) + rAF loop driving CSS ring ─ */
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;
    hostSizeRef.current = { w, h };

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 100);
    camera.position.set(0, 0.55, 4.5);
    camera.lookAt(0, -0.15, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    /* Lights (warm/orange rig) */
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* Floor disc */
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf2f0ea, roughness: 0.92, metalness: 0, envMapIntensity: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    scene.add(floor);

    /* Painted contact shadow */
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

    /* GLB load */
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

    const onResize = () => {
      const wR = host.clientWidth, hR = host.clientHeight;
      if (!wR || !hR) return;
      camera.aspect = wR / hR; camera.updateProjectionMatrix();
      renderer.setSize(wR, hR);
      hostSizeRef.current = { w: wR, h: hR };
    };
    window.addEventListener("resize", onResize);

    /* ─── CSS ring update per frame ─── */
    const n = cards.length;
    const halfN = (n - 1) / 2;

    const updateCards = () => {
      const { w: pw, h: ph } = hostSizeRef.current;
      if (!pw || !ph) return;

      const theta = rotationRef.current;
      const stageCenterY = ph / 2;

      for (let i = 0; i < n; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        // Angle for this card around ring (0 = right, +π/2 = front)
        const angle = (i / n) * Math.PI * 2 + theta + INITIAL_OFFSET;

        // World position in pixel space around the car at origin:
        //   x = R·cos(angle), z = R·sin(angle)
        //   y = (i − halfN)·pitch   (subtle vertical step for helix feel)
        const xPx = Math.cos(angle) * RING_RADIUS_PX;
        const zPx = Math.sin(angle) * RING_RADIUS_PX;
        const yPx = (i - halfN) * HELIX_PITCH;

        // Billboard rotation so the card faces OUTWARD along the radius.
        // CSS rotateY(0) faces +Z; angle=π/2 puts a card at +Z (front),
        // and we want it to face the viewer there → rotateY(0).
        // In general, rotate by (π/2 − angle).
        const rotY = Math.PI / 2 - angle;

        // Angular distance from front-center (angle = π/2).
        // Normalize to [-π, π].
        let angFromFront = angle - Math.PI / 2;
        angFromFront = Math.atan2(Math.sin(angFromFront), Math.cos(angFromFront));
        const absAng = Math.abs(angFromFront);

        if (absAng > VISIBLE_ARC) {
          el.style.visibility = "hidden";
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        // Quadratic fade based on angle from center.
        const arcT = 1 - Math.pow(absAng / VISIBLE_ARC, 2);

        // Projected screen-y (approx): stage center + yPx, independent of
        // perspective (perspective scales but centers stay near here).
        // We use this only to drive the wordmark-zone Y fade.
        const projY = stageCenterY + yPx;
        const yFadeStart = ph * 0.26;
        const yFadeEnd   = ph * 0.16;
        let yFade = 1;
        if (projY < yFadeStart) {
          yFade = Math.max(0, (projY - yFadeEnd) / (yFadeStart - yFadeEnd));
        }

        // Depth sort: cards with sin(angle) > 0 are in front of car (+Z
        // in our mapping), so they sit above the canvas. cos(angle) > 0
        // (right side) is neutral. Behind-car cards get lower opacity &
        // z-index, as required.
        const inFront = Math.sin(angle) > 0; // front half of ring
        const behindCar = !inFront;
        const occlusionAlpha = behindCar ? 0.45 : 1.0;
        const zIdx = behindCar ? 15 : 20;

        const finalAlpha = arcT * yFade * occlusionAlpha;

        if (finalAlpha < 0.02) {
          el.style.visibility = "hidden";
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        el.style.visibility    = "visible";
        el.style.opacity       = String(finalAlpha);
        el.style.zIndex        = String(zIdx);
        el.style.pointerEvents =
          !behindCar && arcT > 0.6 && yFade > 0.7 ? "auto" : "none";

        // CSS transform: translate(-50%,-50%) centers the card on the
        // ring origin, then we push it out in 3D, then billboard.
        el.style.transform =
          `translate(-50%, -50%) ` +
          `translate3d(${xPx}px, ${yPx}px, ${zPx}px) ` +
          `rotateY(${rotY}rad)`;
      }
    };

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      if (modelWrapRef.current) {
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 + rotationRef.current;
      }

      renderer.render(scene, camera);
      updateCards();
    };
    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      pmrem.dispose();
      renderer.dispose();
      host.innerHTML = "";
    };
  }, [cards.length, modelUrl]);

  /* ─── Markup ──────────────────────────────────────────────────────── */
  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden vd-spiral-stage"
      style={{ height: "100vh", background: "transparent" }}
    >
      <div className="relative w-full h-full overflow-hidden">
        {/* ── Wordmark ── */}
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

        {/* ── Visual group — scaled as a unit ── */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: "translateY(-4%) scale(0.9)",
            transformOrigin: "center center",
            zIndex: 1,
          }}
        >
          {/* Canvas sits between back cards (z 15) and front cards (z 20) */}
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
            style={{ zIndex: 10 }}
          />

          {/* CSS-3D stage: perspective + preserve-3d so our translate3d
              + rotateY actually render with depth. */}
          <div
            ref={stageRef}
            className="pointer-events-none"
            style={{
              position: "absolute",
              inset: 0,
              perspective: `${PERSPECTIVE_PX}px`,
              perspectiveOrigin: "50% 50%",
              transformStyle: "preserve-3d",
            }}
          >
            {/* Ring origin = center of viewport. All cards orbit here. */}
            <div
              ref={ringRef}
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: 0,
                height: 0,
                transformStyle: "preserve-3d",
              }}
            >
              {cards.map((card, i) => (
                <SpiralCardShell
                  key={i}
                  card={card}
                  refCb={(el) => { cardRefs.current[i] = el; }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Card shell ────────────────────────────────────────────────────────── */
function SpiralCardShell({
  card,
  refCb,
}: {
  card: SpiralCardDef;
  refCb: (el: HTMLDivElement | HTMLAnchorElement | null) => void;
}) {
  const Icon = ICONS[card.icon] ?? CircleDot;
  const interactive = Boolean(card.href);

  const inner = card.image ? (
    <div className="vd-lg-card vd-lg-card-image" data-interactive={interactive ? "true" : "false"}>
      <div
        className="vd-lg-card-photo"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(255,79,0,0.14), rgba(10,10,10,0.3)), url(${card.image})`,
        }}
      />
      <div className="vd-lg-card-pill">{card.label}</div>
    </div>
  ) : (
    <div className="vd-lg-card" data-interactive={interactive ? "true" : "false"}>
      <div className="vd-lg-card-pill">{card.label}</div>
      <div className="vd-lg-card-icon">
        <Icon className="w-[20px] h-[20px]" strokeWidth={1.75} style={{ color: "var(--ink)" }} />
      </div>
      {card.tagline && <div className="vd-lg-card-tagline">{card.tagline}</div>}
    </div>
  );

  // Absolute-positioned around ring origin (top:0, left:0 of the ring div,
  // which is itself at 50%/50% of the stage). The transform is set per
  // frame with translate(-50%,-50%) translate3d(x,y,z) rotateY(θ).
  const sharedStyle: React.CSSProperties = {
    position: "absolute",
    top: 0,
    left: 0,
    willChange: "transform, opacity",
    visibility: "hidden",
    transformStyle: "preserve-3d",
    backfaceVisibility: "hidden",
  };

  if (interactive && card.href) {
    return (
      <Link
        href={card.href}
        aria-label={card.label}
        ref={refCb as (el: HTMLAnchorElement | null) => void}
        style={sharedStyle}
      >
        {inner}
      </Link>
    );
  }
  return (
    <div
      aria-hidden
      ref={refCb as (el: HTMLDivElement | null) => void}
      style={sharedStyle}
    >
      {inner}
    </div>
  );
}
