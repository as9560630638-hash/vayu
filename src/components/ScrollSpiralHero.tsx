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
   Vayu Drifters — HELIX v3 (tilted ring)

   Mathematical model:
   · Flat ring of N cards at angles θᵢ = i·2π/N
   · Ring is tilted around the Z axis by angle α (right side DOWN, left UP)
   · Scroll rotates all θ values by Δ around the vertical Y axis
   · Visible arc: cards with sin(θ) > threshold (front half)

   Position of card i at scroll angle θ_scroll:
     θ = (i/N)·2π + θ_scroll
     x = R · cos(θ) · cos(α)
     y = R · cos(θ) · sin(α)   ← tilt: right-low, left-high
     z = R · sin(θ)              (front/back depth)

   Billboard: rotateY(π/2 − θ) so each card's face points radially outward.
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

/* ─── Ring geometry ───────────────────────────────────────────────────── */
const RING_RADIUS       = 520;                 // px
const TILT_DEG          = 22;                  // ring tilt: right-low → left-high
const FRONT_ARC_DEG     = 150;                 // degrees of visible front arc
const TOTAL_ROTATIONS   = 1.4;                 // ring turns per full scroll
const CLIMB_ON_SCROLL   = 60;                  // extra upward nudge on scroll
const WHEEL_SENSITIVITY = 1400;

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef  = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const spiralRef     = useRef<HTMLDivElement | null>(null);
  const modelWrapRef  = useRef<THREE.Object3D | null>(null);
  const progressRef   = useRef(0);
  const rotationRef   = useRef(0);

  /* ─── Scroll / transforms ─────────────────────────────────────────── */
  useEffect(() => {
    const n = cards.length;
    const tilt = TILT_DEG * Math.PI / 180;
    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);
    const arcHalf = (FRONT_ARC_DEG / 2) * Math.PI / 180;

    const applyTransforms = () => {
      const layer = spiralRef.current;
      if (!layer) return;
      const children = layer.children;
      const theta = rotationRef.current;
      const climb = -progressRef.current * CLIMB_ON_SCROLL;

      for (let i = 0; i < n; i++) {
        const el = children[i] as HTMLElement | undefined;
        if (!el) continue;

        // Card's angle around the ring's vertical axis
        const angle = (i / n) * Math.PI * 2 + theta;

        // Signed angular distance from front-center (angle = π/2)
        let diff = angle - Math.PI / 2;
        diff = ((diff + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        const absDiff = Math.abs(diff);

        // Hide cards outside the front arc — no rendering = no ghosts
        if (absDiff > arcHalf) {
          el.style.visibility = "hidden";
          continue;
        }

        // ─── Tilted-ring position ───
        // x = R · cos(θ) · cos(α)   | tilt around Z axis
        // y = R · cos(θ) · sin(α)   | right (cos>0) → +y (DOWN), left (cos<0) → −y (UP)
        // z = R · sin(θ)
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const x = RING_RADIUS * cosA * cosTilt;
        const y = RING_RADIUS * cosA * sinTilt + climb;
        const z = RING_RADIUS * sinA;

        // Billboard: card face points radially outward in the XZ plane
        const billboardY = Math.PI / 2 - angle;

        // Smooth fade by angular distance from front-center
        const t = 1 - absDiff / arcHalf;         // 1 at center, 0 at edges
        const opacity = t * t;                    // easeOut curve

        el.style.visibility    = "visible";
        el.style.transform     =
          `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateY(${billboardY}rad)`;
        el.style.opacity       = String(opacity);
        el.style.zIndex        = String(Math.round(z) + 1000);
        el.style.pointerEvents = t > 0.55 ? "auto" : "none";
      }
    };

    applyTransforms();

    /* Wheel → progress, scroll-jacked at page top */
    const onWheel = (e: WheelEvent) => {
      if (window.scrollY > 4) return;
      const delta = e.deltaY;
      const next = progressRef.current + delta / WHEEL_SENSITIVITY;
      if (delta > 0 && progressRef.current >= 1) return;
      if (delta < 0 && progressRef.current <= 0) return;
      e.preventDefault();
      progressRef.current = Math.max(0, Math.min(1, next));
      rotationRef.current = progressRef.current * Math.PI * 2 * TOTAL_ROTATIONS;
      applyTransforms();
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
      applyTransforms();
    };

    window.addEventListener("wheel",      onWheel,      { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove",  onTouchMove,  { passive: false });
    window.addEventListener("resize",     applyTransforms);
    return () => {
      window.removeEventListener("wheel",      onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove",  onTouchMove);
      window.removeEventListener("resize",     applyTransforms);
    };
  }, [cards.length]);

  /* ─── Three.js scene ──────────────────────────────────────────────── */
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;

    const scene = new THREE.Scene();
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

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* Round floor */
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
    };
    window.addEventListener("resize", onResize);

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);
      if (modelWrapRef.current) {
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 + rotationRef.current;
      }
      renderer.render(scene, camera);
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
  }, [modelUrl]);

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

        {/* ── Visual group (car + ring) — scaled as a unit ── */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: "translateY(-4%) scale(0.9)",
            transformOrigin: "center center",
            zIndex: 1,
          }}
        >
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
          />

          {/* ONE spiral layer, tilted ring */}
          <div
            ref={spiralRef}
            className="vd-spiral-root pointer-events-auto"
            style={{ top: "50%", left: "50%", width: 0, height: 0, zIndex: 20 }}
          >
            {cards.map((card, i) => (
              <SpiralCardShell key={i} card={card} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Card shell ────────────────────────────────────────────────────────── */
function SpiralCardShell({ card }: { card: SpiralCardDef }) {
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
    transformStyle: "preserve-3d",
    willChange: "transform, opacity",
    visibility: "hidden",
  };

  if (interactive && card.href) {
    return (
      <Link href={card.href} aria-label={card.label} style={sharedStyle}>
        {inner}
      </Link>
    );
  }
  return <div aria-hidden style={sharedStyle}>{inner}</div>;
}
