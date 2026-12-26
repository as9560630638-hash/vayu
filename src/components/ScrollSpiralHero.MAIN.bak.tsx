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
   Vayu Drifters — HELIX v4 (Approach B: per-frame camera projection)

   Each card is an invisible Object3D marker on a helical path inside a
   rotating Three.js group. Every frame we call `vec.project(camera)` on the
   marker's world position to get NDC, convert to pixels, and apply a plain
   2D `translate3d(px, py, 0) scale(persp)` on an HTML card div.

   Depth-sort against the car's bounding-sphere Z (camera space):
     · behind car  → z-index 5, reduced opacity  (canvas sits at z-index 10)
     · in front    → z-index 20, full opacity

   White gradient fog fade below the DRIFTERS wordmark via CSS mask-image on
   the spiral-layer container — cards dissolve as they rise past it.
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

/* ─── Helix geometry (Three.js world units) ────────────────────────────── */
// At camera distance 4.5 with FOV 28°, visible world width at origin is
// ~2.24 units. Keep HELIX_RADIUS < 1.1 so cards stay inside the viewport.
const HELIX_RADIUS      = 1.3;
const HELIX_HEIGHT      = 0.3;
const HELIX_TURNS       = 1;
const HELIX_Y_OFFSET    = -0.25;
const TOTAL_ROTATIONS   = 1.4;    // scroll turns per full progress
const WHEEL_SENSITIVITY = 1400;
const BASE_SCALE        = 1.0;    // scale at camera distance ~ 4.5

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

  /* ─── Three.js scene + helix markers + projection loop ────────────── */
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

    /* Lights — copied from current file */
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* Floor */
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

    /* ─── Helix: invisible Object3D markers in a rotating group ─── */
    const n = cards.length;
    const helixGroup = new THREE.Group();
    helixGroup.position.y = HELIX_Y_OFFSET;  // park the ring at the car's waist
    scene.add(helixGroup);
    helixGroupRef.current = helixGroup;

    const markers: THREE.Object3D[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 * HELIX_TURNS;           // [0, 2π·TURNS]
      const yNorm = (i / Math.max(1, n - 1)) - 0.5;            // [-0.5, 0.5]
      const marker = new THREE.Object3D();
      marker.position.set(
        HELIX_RADIUS * Math.cos(t),
        yNorm * HELIX_HEIGHT,                                   // very subtle tilt
        HELIX_RADIUS * Math.sin(t),
      );
      helixGroup.add(marker);
      markers.push(marker);
    }
    markersRef.current = markers;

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

    /* ─── Projection helpers ─── */
    const vec = new THREE.Vector3();
    const carWorldPos = new THREE.Vector3();
    const carCamSpace = new THREE.Vector3();
    const cardCamSpace = new THREE.Vector3();

    const projectCards = () => {
      const cam = cameraRef.current;
      if (!cam) return;
      const { w: pw, h: ph } = hostSizeRef.current;
      if (!pw || !ph) return;

      // Determine car's camera-space Z (negative Z = in front of camera)
      // and its bounding-sphere half-depth so "behind the car" means
      // beyond the far side of the car model.
      let carZ = 0;
      let carDepthHalf = 0.9; // fallback (car is roughly 1.8 units deep after scale)
      if (modelWrapRef.current) {
        modelWrapRef.current.getWorldPosition(carWorldPos);
        carCamSpace.copy(carWorldPos).applyMatrix4(cam.matrixWorldInverse);
        carZ = carCamSpace.z;
        // Approximate the car's depth half-extent from its scaled bounding box:
        const bbox = new THREE.Box3().setFromObject(modelWrapRef.current);
        const bsz = new THREE.Vector3(); bbox.getSize(bsz);
        carDepthHalf = Math.max(bsz.x, bsz.z) * 0.5;
      }

      const centerX = pw / 2;
      const centerY = ph / 2;

      for (let i = 0; i < markersRef.current.length; i++) {
        const marker = markersRef.current[i];
        const el = cardRefs.current[i];
        if (!el) continue;

        marker.getWorldPosition(vec);

        // Camera-space Z for depth sort
        cardCamSpace.copy(vec).applyMatrix4(cam.matrixWorldInverse);
        const cardZ = cardCamSpace.z;

        // NDC via projection
        vec.project(cam);

        // Behind camera → hide
        if (vec.z >= 1 || vec.z <= -1) {
          el.style.visibility = "hidden";
          continue;
        }

        const px = centerX + vec.x * centerX;
        const py = centerY - vec.y * centerY;

        // Perspective scale from NDC-depth; nearer (smaller vec.z) → bigger.
        // vec.z is in [-1, 1]; map so center card is ~1.0.
        const perspScale = BASE_SCALE * (1.0 / (1.0 + 0.9 * vec.z));
        const clampedScale = Math.max(0.35, Math.min(1.25, perspScale));

        // Depth cue via opacity + z-index (all cards above canvas)
        const behindCar = cardZ < carZ - carDepthHalf;
        const occlusionAlpha = behindCar ? 0.45 : 1.0;
        const depthZ = Math.round(30 + Math.min(10, Math.max(-10, -cardZ - 4.5)));

        // Y-fade: cards climbing toward the wordmark fade and blur.
        // Fade band is absolute pixels from the top of the host, matching
        // where the DRIFTERS wordmark visually ends (~22% of viewport).
        const yFadeStart = ph * 0.26;
        const yFadeEnd   = ph * 0.16;
        let yFade = 1;
        let yBlur = 0;
        if (py < yFadeStart) {
          const t = Math.max(0, (py - yFadeEnd) / (yFadeStart - yFadeEnd));
          yFade = t;
          yBlur = (1 - t) * 6;
        }

        el.style.visibility    = yFade > 0.02 ? "visible" : "hidden";
        el.style.transform     =
          `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) scale(${clampedScale})`;
        el.style.opacity       = String(occlusionAlpha * yFade);
        el.style.filter        = yBlur > 0.1 ? `blur(${yBlur}px)` : "none";
        el.style.zIndex        = String(depthZ);
        el.style.pointerEvents =
          !behindCar && clampedScale > 0.55 && yFade > 0.7 ? "auto" : "none";
      }
    };

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      // Rotate helix + car together via scroll progress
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
          {/* Canvas sits between back cards (z 5) and front cards (z 20) */}
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
            style={{ zIndex: 10 }}
          />

          {/* Spiral layer: fog fade below wordmark via mask-image.
              Uses `inset: 0` + absolute-positioned cards whose transform
              places them at projected pixel coordinates. */}
          <div
            ref={spiralRef}
            className="pointer-events-none"
            style={{
              position: "absolute",
              inset: 0,
              // Fade mask disabled while diagnosing card visibility; will re-enable once we confirm cards paint
              // WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, transparent 15%, black 30%)",
              // maskImage:       "linear-gradient(to bottom, transparent 0%, transparent 15%, black 30%)",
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

  // Absolute-positioned shell. transform is set per-frame by the projection
  // loop — we use top:0, left:0 and the transform includes translate(-50%,-50%)
  // after the pixel translate to center the card on its projected point.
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
