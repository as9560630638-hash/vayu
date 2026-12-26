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
   Vayu Drifters — HELIX V1 (projected-DOM, geometry-fixed)

   Same projected-DOM technique as the baseline ScrollSpiralHero, but with
   the geometry corrected so cards orbit AROUND the car, never through it:

     1. Measure the car's bounding sphere after GLB load.
     2. Set HELIX_RADIUS = carRadius × 1.6 so cards sit well outside the
        vehicle silhouette.
     3. Camera pulled back to z=6.5 with FOV=25 to frame the wider ring.
     4. Height variation is small (0.35 units total) — a gentle tilt rather
        than a full staircase.
     5. All cards render ABOVE the canvas (z-index 20..40 sorted by camera
        Z); nothing is ever hidden behind the floor pixels.
     6. JS-driven Y-fade at the top of the viewport instead of CSS mask.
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

/* ─── Helix geometry (world units) ─────────────────────────────────────── */
// HELIX_RADIUS is a FALLBACK — the real value is recomputed from the car's
// bounding sphere after the GLB loads (carRadius × RADIUS_SAFETY_MULT).
const HELIX_RADIUS_FALLBACK = 2.1;
const RADIUS_SAFETY_MULT    = 1.6;   // car bounding-sphere radius × 1.6
const BBOX_SAFETY_MULT      = 1.3;   // bounding-sphere safety padding
const HELIX_HEIGHT          = 0.35;  // total vertical spread (barely a tilt)
const HELIX_TURNS           = 1;
const HELIX_Y_OFFSET        = -0.15; // ring sits at the vehicle's waist
const TOTAL_ROTATIONS       = 1.4;
const WHEEL_SENSITIVITY     = 1400;
const BASE_SCALE            = 1.0;

/* ─── Camera (pulled back + narrower FOV to fit car + wider ring) ─────── */
const CAM_FOV = 25;
const CAM_POS: [number, number, number] = [0, 0.55, 6.5];
const CAM_LOOKAT: [number, number, number] = [0, -0.15, 0];

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef   = useRef<HTMLDivElement | null>(null);
  const canvasHostRef  = useRef<HTMLDivElement | null>(null);
  const spiralRef      = useRef<HTMLDivElement | null>(null);
  const cardRefs       = useRef<Array<HTMLDivElement | HTMLAnchorElement | null>>([]);
  const modelWrapRef   = useRef<THREE.Object3D | null>(null);
  const helixGroupRef  = useRef<THREE.Group | null>(null);
  const markersRef     = useRef<THREE.Object3D[]>([]);
  const cameraRef      = useRef<THREE.PerspectiveCamera | null>(null);
  const hostSizeRef    = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const progressRef    = useRef(0);
  const rotationRef    = useRef(0);
  const helixRadiusRef = useRef<number>(HELIX_RADIUS_FALLBACK);

  /* ─── Scroll-jack (unchanged) ─────────────────────────────────────── */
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

  /* ─── Scene + helix markers + projection loop ─────────────────────── */
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;
    hostSizeRef.current = { w, h };

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAM_FOV, w / h, 0.1, 100);
    camera.position.set(...CAM_POS);
    camera.lookAt(...CAM_LOOKAT);
    cameraRef.current = camera;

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

    /* Lights (unchanged) */
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* Floor (unchanged) */
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf2f0ea, roughness: 0.92, metalness: 0, envMapIntensity: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    scene.add(floor);

    /* Painted contact shadow (unchanged) */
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

    /* ─── Rotating helix group (markers added after GLB load so we can
       use the real bounding-sphere radius). ────────────────────────── */
    const helixGroup = new THREE.Group();
    helixGroup.position.y = HELIX_Y_OFFSET;
    scene.add(helixGroup);
    helixGroupRef.current = helixGroup;

    const buildMarkers = (radius: number) => {
      // Clean up any pre-existing markers (hot reload safety)
      while (helixGroup.children.length) helixGroup.remove(helixGroup.children[0]);
      markersRef.current = [];
      const n = cards.length;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2 * HELIX_TURNS;
        const yNorm = (i / Math.max(1, n - 1)) - 0.5;
        const marker = new THREE.Object3D();
        marker.position.set(
          radius * Math.cos(t),
          yNorm * HELIX_HEIGHT,
          radius * Math.sin(t),
        );
        helixGroup.add(marker);
        markersRef.current.push(marker);
      }
    };

    // Build with fallback radius first so cards have somewhere to live
    // during the GLB load window.
    buildMarkers(HELIX_RADIUS_FALLBACK);

    /* GLB load + measure bounding sphere → rebuild helix at real radius */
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

        // Recompute bounding sphere *after* the wrap transform is applied.
        const worldBox = new THREE.Box3().setFromObject(wrap);
        const worldSize = new THREE.Vector3(); worldBox.getSize(worldSize);
        // "Car's silhouette radius" on the XZ plane = max of X/Z half-extents.
        // We don't use Y because the helix orbits horizontally — vertical
        // extent isn't what cards collide with.
        const carRadius = Math.max(worldSize.x, worldSize.z) * 0.5 * BBOX_SAFETY_MULT;
        const helixRadius = carRadius * RADIUS_SAFETY_MULT;
        helixRadiusRef.current = helixRadius;

        // Rebuild markers at the measured radius.
        buildMarkers(helixRadius);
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

    /* ─── Projection helpers ─── */
    const vec = new THREE.Vector3();
    const cardCamSpace = new THREE.Vector3();

    const projectCards = () => {
      const cam = cameraRef.current;
      if (!cam) return;
      const { w: pw, h: ph } = hostSizeRef.current;
      if (!pw || !ph) return;

      const centerX = pw / 2;
      const centerY = ph / 2;

      // Collect projection data first so we can sort by camera-space Z and
      // assign z-index 20..40 with the closest card on top.
      const items: {
        i: number;
        el: HTMLDivElement | HTMLAnchorElement;
        px: number;
        py: number;
        ndcZ: number;
        camZ: number;
        onScreen: boolean;
      }[] = [];

      for (let i = 0; i < markersRef.current.length; i++) {
        const marker = markersRef.current[i];
        const el = cardRefs.current[i];
        if (!el) continue;

        marker.getWorldPosition(vec);
        cardCamSpace.copy(vec).applyMatrix4(cam.matrixWorldInverse);
        const camZ = cardCamSpace.z;

        vec.project(cam);
        const onScreen = vec.z > -1 && vec.z < 1;
        const px = centerX + vec.x * centerX;
        const py = centerY - vec.y * centerY;

        items.push({ i, el, px, py, ndcZ: vec.z, camZ, onScreen });
      }

      // Depth sort: more-negative camZ = further away → lower z-index.
      // Sort ascending so the closest card (largest camZ, i.e. closest to 0)
      // gets the highest z-index.
      const sorted = [...items].sort((a, b) => a.camZ - b.camZ);
      const zBase = 20;
      const zRange = sorted.length ? (sorted.length - 1) : 0;
      sorted.forEach((it, rank) => {
        // rank 0 = furthest; rank last = closest
        const zIndex = zBase + Math.round((rank / Math.max(1, zRange)) * 20);
        (it as typeof it & { zIndex: number }).zIndex = zIndex;
      });

      // Figure out camZ range for opacity ramp.
      let minCamZ = Infinity, maxCamZ = -Infinity;
      for (const it of items) {
        if (it.camZ < minCamZ) minCamZ = it.camZ;
        if (it.camZ > maxCamZ) maxCamZ = it.camZ;
      }
      const camZSpan = Math.max(0.001, maxCamZ - minCamZ);

      for (const it of items) {
        const { el, px, py, ndcZ, camZ, onScreen } = it;

        if (!onScreen) {
          el.style.visibility = "hidden";
          continue;
        }

        // Perspective scale from NDC-depth; nearer (smaller ndcZ) → bigger.
        const perspScale = BASE_SCALE * (1.0 / (1.0 + 0.9 * ndcZ));
        const clampedScale = Math.max(0.4, Math.min(1.25, perspScale));

        // Opacity depth ramp: furthest → 0.45, closest → 1.0
        const t = (camZ - minCamZ) / camZSpan; // 0 = furthest, 1 = closest
        const depthAlpha = 0.45 + t * 0.55;

        // Y-fade (blur ramp) near the wordmark band
        const yFadeStart = ph * 0.26;
        const yFadeEnd   = ph * 0.16;
        let yFade = 1;
        let yBlur = 0;
        if (py < yFadeStart) {
          const k = Math.max(0, (py - yFadeEnd) / (yFadeStart - yFadeEnd));
          yFade = k;
          yBlur = (1 - k) * 6;
        }

        const zIndex = (it as typeof it & { zIndex: number }).zIndex ?? 20;

        el.style.visibility    = yFade > 0.02 ? "visible" : "hidden";
        el.style.transform     =
          `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) scale(${clampedScale})`;
        el.style.opacity       = String(depthAlpha * yFade);
        el.style.filter        = yBlur > 0.1 ? `blur(${yBlur}px)` : "none";
        el.style.zIndex        = String(zIndex);
        el.style.pointerEvents =
          depthAlpha > 0.7 && clampedScale > 0.55 && yFade > 0.7 ? "auto" : "none";
      }
    };

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      if (helixGroupRef.current) {
        helixGroupRef.current.rotation.y = rotationRef.current;
      }
      if (modelWrapRef.current) {
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 + rotationRef.current;
      }

      renderer.render(scene, camera);
      projectCards();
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
          {/* Canvas sits BELOW every card (z-index 10). Cards are 20..40. */}
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
            style={{ zIndex: 10 }}
          />

          {/* Spiral layer: no CSS mask — fade handled per-card in JS. */}
          <div
            ref={spiralRef}
            className="pointer-events-none"
            style={{
              position: "absolute",
              inset: 0,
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

  const sharedStyle: React.CSSProperties = {
    position: "absolute",
    top: 0,
    left: 0,
    willChange: "transform, opacity",
    visibility: "hidden",
    transformOrigin: "center center",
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
