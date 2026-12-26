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
   Vayu Drifters — HELIX v5 (Pure pixel-space elliptical ring)

   VARIANT 5 approach: no Three.js projection, no CSS3D math. Cards live in
   screen space as absolute HTML elements positioned on a flat ellipse
   centered on the car's visual waist. Because the ring is computed in
   pixels — not derived from scene math — it CAN'T end up inside the car.

   Ring geometry per card i:
     angle = (i/N)·2π + scrollAngle + initialOffset
     x     = CENTER_X + RING_RX · cos(angle)
     y     = CENTER_Y + RING_RY · sin(angle) · TILT_FACTOR
     scale = 0.65 + 0.35 · (sin(angle)+1)/2

   Front half (sin > 0): z-index 20, full opacity (above canvas @ z 10).
   Back  half (sin < 0): z-index 5,  0.35 opacity (behind canvas).

   Scroll-jack advances scrollAngle AND rotates the Three.js car model
   synchronously; releases to native scroll at progress=1.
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

/* ─── Ring geometry (pixels) ───────────────────────────────────────────── */
const RING_RX          = 480;   // horizontal radius in px (cards orbit this wide around car)
const RING_RY          = 180;   // vertical radius in px
const TILT_FACTOR      = 0.35;  // flatten Y so ring reads as a shallow ellipse
const CENTER_Y_FRAC    = 0.55;  // 55% of viewport height ≈ car waist
const TOTAL_ROTATIONS  = 1.4;   // scroll turns per full progress
const WHEEL_SENSITIVITY = 1400;

export default function ScrollSpiralHeroV5({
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

  /* ─── Three.js scene (car only — no helix markers here) ───────────── */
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

    /* Lights */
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

    /* ─── Pure pixel-space ring layout ─── */
    const N = Math.max(1, cards.length);
    const layoutCards = () => {
      const { w: pw, h: ph } = hostSizeRef.current;
      if (!pw || !ph) return;

      const centerX = pw / 2;
      const centerY = ph * CENTER_Y_FRAC;

      // Scale ring radii down on narrow viewports so the orbit still fits.
      // At 1280+ px wide use the full declared radius; below that interpolate.
      const widthFactor = Math.min(1, Math.max(0.55, pw / 1280));
      const rx = RING_RX * widthFactor;
      const ry = RING_RY * widthFactor;

      const scrollAngle = rotationRef.current;      // same as car's rotation
      const initialOffset = -Math.PI / 2;           // start the "front" card near bottom-center

      const yFadeStart = ph * 0.26;
      const yFadeEnd   = ph * 0.16;

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const angle = (i / N) * Math.PI * 2 + scrollAngle + initialOffset;
        const c = Math.cos(angle);
        const s = Math.sin(angle);

        const px = centerX + rx * c;
        const py = centerY + ry * s * TILT_FACTOR;
        const scale = 0.65 + 0.35 * (s + 1) / 2;

        // Depth split: front half above canvas, back half behind.
        const front = s > 0;
        const baseAlpha = front ? 1.0 : 0.35;
        const zIndex = front ? 20 : 5;

        // Y-fade: cards climbing toward the wordmark fade + blur.
        let yFade = 1;
        let yBlur = 0;
        if (py < yFadeStart) {
          const t = Math.max(0, (py - yFadeEnd) / (yFadeStart - yFadeEnd));
          yFade = t;
          yBlur = (1 - t) * 6;
        }

        el.style.visibility = yFade > 0.02 ? "visible" : "hidden";
        el.style.transform  =
          `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) scale(${scale})`;
        el.style.opacity    = String(baseAlpha * yFade);
        el.style.filter     = yBlur > 0.1 ? `blur(${yBlur}px)` : "none";
        el.style.zIndex     = String(zIndex);
        el.style.pointerEvents =
          front && scale > 0.75 && yFade > 0.7 ? "auto" : "none";
      }
    };

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      // Rotate car to match the ring's scroll angle.
      if (modelWrapRef.current) {
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 + rotationRef.current;
      }

      renderer.render(scene, camera);
      layoutCards();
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

          {/* Pixel-space ring layer */}
          <div
            ref={spiralRef}
            className="pointer-events-none"
            style={{ position: "absolute", inset: 0 }}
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
