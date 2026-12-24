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

export type SpiralCardDef = {
  label: string;
  icon: keyof typeof ICONS;
  href?: string;
  image?: string;   // optional — if set, card renders as image/achievement card
};

const ICONS = {
  Braking: CircleDot,
  Speed: Gauge,
  Engine: Plus,
  Chassis: Hexagon,
  Cog, Wind, Flame, Trophy, Layers, UserPlus, Circle, Clock,
} as const;

type Props = {
  modelUrl: string;
  cards: SpiralCardDef[];
  wordmarkTop: string;
  wordmarkPixel: string;
};

const RING_RADIUS     = 460;
const HELIX_PITCH     = 62;    // significant vertical spread → true spiral, not ring
const CLIMB_DISTANCE  = 320;
const TOTAL_ROTATION  = Math.PI * 1.6;
const FRONT_THRESHOLD = 0.42;
const WHEEL_SENSITIVITY = 1400; // px of wheel delta to complete full rotation

/**
 * Minimal scroll-driven 3D spiral:
 *  · WebGL vehicle at center with PMREM-based image-based lighting
 *  · HTML liquid-glass card ring layered above (CSS 3D transforms)
 *  · Same scroll-derived rotation drives model + cards
 *  · Back-half cards are culled, front cards fade in with scale
 */
export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef   = useRef<HTMLDivElement | null>(null);
  const canvasHostRef  = useRef<HTMLDivElement | null>(null);
  const spiralLayerRef = useRef<HTMLDivElement | null>(null);
  const modelWrapRef   = useRef<THREE.Object3D | null>(null);
  const rotationRef    = useRef(0);
  const progressRef    = useRef(0);

  // ─── Wheel → rotation (scroll-jacked while hero is at top) ─────────
  useEffect(() => {
    const applyCardTransforms = () => {
      const theta = rotationRef.current;
      const climb = progressRef.current * CLIMB_DISTANCE;
      const layer = spiralLayerRef.current;
      if (!layer) return;
      const nodes = layer.children;
      const n = cards.length;
      for (let i = 0; i < nodes.length && i < n; i++) {
        const el = nodes[i] as HTMLElement;
        const baseAngle = (i / n) * Math.PI * 2;
        const baseY     = (i - n / 2) * HELIX_PITCH;
        const angle = baseAngle + theta;
        const x = Math.cos(angle) * RING_RADIUS;
        const z = Math.sin(angle) * RING_RADIUS;
        const y = baseY - climb;
        const front = (z + RING_RADIUS) / (RING_RADIUS * 2);

        let opacity: number;
        let scale: number;
        if (front < FRONT_THRESHOLD) {
          opacity = 0;
          scale   = 0.75;
        } else {
          const k = (front - FRONT_THRESHOLD) / (1 - FRONT_THRESHOLD);
          opacity = 0.35 + k * 0.65;
          scale   = 0.86 + k * 0.14;
        }
        el.style.transform     = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) scale(${scale})`;
        el.style.opacity       = String(opacity);
        el.style.zIndex        = String(Math.round(front * 100));
        el.style.pointerEvents = opacity < 0.1 ? "none" : "auto";
      }
    };
    // Initial placement (progress=0)
    applyCardTransforms();

    const onWheel = (e: WheelEvent) => {
      // Only scroll-jack while the page is at the hero (top of document)
      if (window.scrollY > 4) return;

      const delta = e.deltaY;
      const next  = progressRef.current + delta / WHEEL_SENSITIVITY;

      // Let normal scroll take over at the boundaries
      if (delta > 0 && progressRef.current >= 1) return;  // past end → scroll down page
      if (delta < 0 && progressRef.current <= 0) return;  // past start → bounce

      e.preventDefault();
      progressRef.current = Math.max(0, Math.min(1, next));
      rotationRef.current = progressRef.current * TOTAL_ROTATION;
      applyCardTransforms();
    };

    // Touch support (mobile)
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
      rotationRef.current = progressRef.current * TOTAL_ROTATION;
      applyCardTransforms();
    };

    window.addEventListener("wheel",      onWheel,      { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove",  onTouchMove,  { passive: false });
    window.addEventListener("resize",     applyCardTransforms);
    return () => {
      window.removeEventListener("wheel",      onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove",  onTouchMove);
      window.removeEventListener("resize",     applyCardTransforms);
    };
  }, [cards.length]);

  // ─── Three.js scene + PMREM environment + model ───────────────────
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    // Pulled back so the model fits in the lower-center only (leaves room for wordmark above)
    camera.position.set(0, 0.6, 8.8);
    camera.lookAt(0, -0.5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // ─── Image-based lighting via PMREM + RoomEnvironment ───────
    // Gives the metallic paint REAL reflections (the glossy pop)
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // ─── Studio key + fill + orange rim ─────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(5, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far  = 20;
    key.shadow.bias = -0.0003;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 1.1);
    fill.position.set(-6, 3, 4);
    scene.add(fill);
    const rim  = new THREE.DirectionalLight(0xff4f00, 2.4);
    rim.position.set(-4, 2, -6);
    scene.add(rim);
    const back = new THREE.DirectionalLight(0xffffff, 0.8);
    back.position.set(0, 5, -5);
    scene.add(back);

    // ─── Soft shadow catcher ground disc ────────────────────────
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xefede6, roughness: 0.95, metalness: 0,
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4.5, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.35;
    ground.receiveShadow = true;
    scene.add(ground);

    // ─── Load GLB ────────────────────────────────────────────────
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return;
        const obj = gltf.scene;

        obj.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
          const apply = (m: THREE.MeshStandardMaterial) => {
            if (!m || !("isMeshStandardMaterial" in m) || !m.isMeshStandardMaterial) return;
            // Glossy metallic paint look for body panels
            m.metalness = Math.min(1, (m.metalness ?? 0) + 0.5);
            m.roughness = Math.max(0.15, (m.roughness ?? 1) - 0.45);
            m.envMapIntensity = 1.4;
            m.needsUpdate = true;
          };
          if (Array.isArray(mat)) mat.forEach(apply); else apply(mat);
        });

        // Center + scale
        const box    = new THREE.Box3().setFromObject(obj);
        const size   = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale  = 3.4 / maxDim;
        obj.position.sub(center);
        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        wrap.position.y = -0.4;
        scene.add(wrap);
        modelWrapRef.current = wrap;
      },
      undefined,
      () => {
        // Fallback: small polished sphere so the hero isn't empty
        const geo = new THREE.SphereGeometry(1, 48, 48);
        const mat = new THREE.MeshStandardMaterial({ color: 0x151515, metalness: 1, roughness: 0.15, envMapIntensity: 1.4 });
        const sphere = new THREE.Mesh(geo, mat);
        scene.add(sphere);
        modelWrapRef.current = sphere;
      }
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
        modelWrapRef.current.rotation.y = rotationRef.current;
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
        {/* ── Pixel wordmark — BIG, anchored high so only its feet get covered ── */}
        <div
          className="absolute left-0 right-0 flex flex-col items-center pointer-events-none z-0 text-center"
          style={{ top: "11%" }}
        >
          <div
            className="vd-wordmark-thin mb-2 opacity-80"
            style={{ fontSize: "clamp(1rem,1.9vw,1.4rem)" }}
          >
            {wordmarkTop}
          </div>
          <div
            className="vd-wordmark-pixel"
            style={{ fontSize: "clamp(3.5rem,13vw,10rem)", lineHeight: "0.86" }}
          >
            {wordmarkPixel}
          </div>
        </div>

        {/* ── Three.js canvas (model) ──────────────────── */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full z-10"
          aria-label="Interactive 3D vehicle model"
        />

        {/* ── Liquid-glass card ring (HTML CSS 3D) ──────── */}
        <div
          ref={spiralLayerRef}
          className="vd-spiral-root"
          style={{ top: "50%", left: "50%", width: 0, height: 0, zIndex: 20 }}
        >
          {cards.map((card, i) => {
            const Icon = ICONS[card.icon] ?? CircleDot;
            const interactive = Boolean(card.href);
            const inner = card.image ? (
              <div
                className="vd-lg-card vd-lg-card-image"
                data-interactive={interactive ? "true" : "false"}
              >
                <div
                  className="vd-lg-card-photo"
                  style={{
                    backgroundImage: `linear-gradient(135deg, rgba(255,79,0,0.14), rgba(10,10,10,0.3)), url(${card.image})`,
                  }}
                />
                <div className="vd-lg-card-pill">{card.label}</div>
              </div>
            ) : (
              <div
                className="vd-lg-card"
                data-interactive={interactive ? "true" : "false"}
              >
                <div className="vd-lg-card-pill">{card.label}</div>
                <div className="vd-lg-card-icon">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} style={{ color: "var(--ink)" }} />
                </div>
              </div>
            );
            return interactive ? (
              <Link
                key={i}
                href={card.href as string}
                aria-label={card.label}
                style={{
                  position: "absolute",
                  top: "50%", left: "50%",
                  transformStyle: "preserve-3d",
                  willChange: "transform, opacity",
                }}
              >
                {inner}
              </Link>
            ) : (
              <div
                key={i}
                aria-hidden
                style={{
                  position: "absolute",
                  top: "50%", left: "50%",
                  transformStyle: "preserve-3d",
                  willChange: "transform, opacity",
                }}
              >
                {inner}
              </div>
            );
          })}
        </div>

        {/* ── Scroll hint ───────────────────────────────── */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div
            className="px-3.5 py-1.5 rounded-full flex items-center gap-2"
            style={{
              background: "rgba(255,255,255,0.65)",
              backdropFilter: "blur(14px) saturate(1.8)",
              WebkitBackdropFilter: "blur(14px) saturate(1.8)",
              border: "1px solid rgba(255,255,255,0.9)",
              boxShadow: "0 2px 8px rgba(10,10,10,0.06)",
            }}
          >
            <span className="font-mono-tech text-[0.58rem] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
              Scroll
            </span>
            <span className="w-1 h-1 rounded-full" style={{ background: "var(--orange)" }} />
          </div>
        </div>
      </div>
    </section>
  );
}
