"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  CircleDot, Gauge, Plus, X, Zap, Circle, Layers,
  UserPlus, Cog, Wind, Flame, Trophy,
} from "lucide-react";

export type SpiralCardDef = {
  label: string;
  tagline: string;
  icon: keyof typeof ICONS;
  href?: string;
};

const ICONS = {
  Braking: CircleDot,
  Speed: Gauge,
  Engine: Plus,
  Chassis: X,
  Zap, Circle, Layers, UserPlus, Cog, Wind, Flame, Trophy,
} as const;

type Props = {
  modelUrl: string;
  cards: SpiralCardDef[];
  wordmarkTop: string;      // "VAYU"
  wordmarkPixel: string;    // "DRIFTERS"
};

const RING_RADIUS = 380;       // px — distance of cards from center
const HELIX_PITCH = 36;        // px — vertical offset per card index (the helix)
const CLIMB_DISTANCE = 460;    // px — how far the whole spiral translates up on full scroll
const TOTAL_ROTATION = Math.PI * 2.5; // 2.5 full turns through the hero scroll

/**
 * ScrollSpiralHero
 * - Three.js canvas renders the central 3D vehicle model
 * - HTML cards are arranged in a helix around a shared rotation axis
 * - Scroll progress drives BOTH the model's rotation.y AND each card's position
 * - Interactive cards (href set) link out; others are decorative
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

  // ─── Scroll → rotation / climb ─────────────────────────────────────
  useEffect(() => {
    const applyCardTransforms = () => {
      const theta  = rotationRef.current;
      const prog   = progressRef.current;
      const climb  = prog * CLIMB_DISTANCE;
      const layer  = spiralLayerRef.current;
      if (!layer) return;
      const nodes = layer.children;
      const n = cards.length;
      for (let i = 0; i < nodes.length && i < n; i++) {
        const el = nodes[i] as HTMLElement;
        const baseAngle = (i / n) * Math.PI * 2;
        const baseY     = (i - n / 2) * HELIX_PITCH;
        const angle     = baseAngle + theta;
        const x = Math.cos(angle) * RING_RADIUS;
        const z = Math.sin(angle) * RING_RADIUS;
        const y = baseY - climb;
        // Front vs back: z<0 means on the far side of the ring
        const front     = (z + RING_RADIUS) / (RING_RADIUS * 2); // 0=back, 1=front
        const opacity   = 0.15 + front * 0.85;
        const scale     = 0.72 + front * 0.28;
        el.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) scale(${scale})`;
        el.style.opacity   = String(opacity);
        el.style.zIndex    = String(Math.round(front * 100));
      }
    };

    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh   = window.innerHeight;
      const total = rect.height - vh;
      const scrolled = Math.max(0, -rect.top);
      const p = total > 0 ? Math.max(0, Math.min(1, scrolled / total)) : 0;
      progressRef.current = p;
      rotationRef.current = p * TOTAL_ROTATION;
      applyCardTransforms();
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [cards.length]);

  // ─── Three.js scene + GLB loader ──────────────────────────────────
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 1.4, 6.8);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // ─── Studio lighting for a light paper background ────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key  = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 7, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.8);
    fill.position.set(-5, 3, 4);
    scene.add(fill);
    const rim  = new THREE.DirectionalLight(0xff4f00, 0.9);
    rim.position.set(-4, 2, -5);
    scene.add(rim);
    const back = new THREE.DirectionalLight(0xffffff, 0.55);
    back.position.set(0, 4, -6);
    scene.add(back);

    // Soft shadow catcher disk under vehicle
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x101010, transparent: true, opacity: 0.18,
    });
    const shadowGeo = new THREE.CircleGeometry(2.2, 48);
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = -0.92;
    scene.add(shadowDisc);

    // ─── Load GLB ────────────────────────────────────────────────
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return;
        const obj = gltf.scene;

        // Boost metallic / glossy paint look without overriding geometry
        obj.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
            const apply = (m: THREE.MeshStandardMaterial) => {
              if (!m || !("isMeshStandardMaterial" in m) || !m.isMeshStandardMaterial) return;
              m.metalness = Math.min(1, (m.metalness ?? 0) + 0.45);
              m.roughness = Math.max(0.1, (m.roughness ?? 1) - 0.35);
              m.envMapIntensity = 1.2;
              m.needsUpdate = true;
            };
            if (Array.isArray(mat)) mat.forEach(apply); else apply(mat);
          }
        });

        // Normalize scale + center
        const box    = new THREE.Box3().setFromObject(obj);
        const size   = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale  = 3.4 / maxDim;
        obj.position.sub(center);

        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        // A slight downward offset so it sits on the shadow disc
        wrap.position.y = -0.15;
        scene.add(wrap);
        modelWrapRef.current = wrap;
      },
      undefined,
      () => {
        // On load fail, show a placeholder cube so the scene isn't empty
        const geo = new THREE.BoxGeometry(2, 1, 3);
        const mat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.9, roughness: 0.2 });
        const cube = new THREE.Mesh(geo, mat);
        scene.add(cube);
        modelWrapRef.current = cube;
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
      renderer.dispose();
      host.innerHTML = "";
    };
  }, [modelUrl]);

  return (
    <section
      ref={containerRef}
      className="relative"
      style={{ height: "280vh" /* 2.8 viewport-heights of scroll runway */ }}
    >
      {/* ── Sticky viewport ────────────────────────────────────── */}
      <div
        className="sticky top-0 w-full h-screen vd-spiral-stage overflow-hidden"
        style={{ background: "transparent" }}
      >
        {/* Subtle paper-grain accent behind everything */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 60% 40% at 50% 50%, rgba(255,79,0,0.04) 0%, transparent 70%)",
          }}
        />

        {/* Pixel wordmark — behind the model */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
          <div className="text-center" style={{ transform: "translateY(-8%)" }}>
            <div className="vd-wordmark-thin text-[clamp(1.4rem,3vw,2.2rem)] mb-1 opacity-85">
              {wordmarkTop}
              <span className="inline-block ml-2 align-middle">
                <span className="inline-block w-2.5 h-2.5 bg-black mr-1" />
                <span className="inline-block w-2.5 h-2.5 bg-black" />
              </span>
            </div>
            <div className="vd-wordmark-pixel text-[clamp(4rem,14vw,12rem)]">
              {wordmarkPixel}
            </div>
          </div>
        </div>

        {/* Three.js canvas layer — center model */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full z-10"
          aria-label="Interactive 3D vehicle model"
        />

        {/* HTML spiral layer — above canvas */}
        <div
          ref={spiralLayerRef}
          className="vd-spiral-root"
          style={{
            top: "50%",
            left: "50%",
            width: 0,
            height: 0,
            zIndex: 20,
          }}
        >
          {cards.map((card, i) => {
            const Icon = ICONS[card.icon] ?? CircleDot;
            const interactive = Boolean(card.href);
            const inner = (
              <>
                <div className="flex justify-center">
                  <div
                    className="px-3 py-1 rounded-full text-[0.68rem] font-medium"
                    style={{
                      background: "var(--surface)",
                      border: "1px solid var(--line)",
                      color: "var(--ink)",
                    }}
                  >
                    {card.label}
                  </div>
                </div>
                <div className="flex justify-center">
                  <div className="vd-spiral-icon">
                    <Icon className="w-4 h-4" style={{ color: "var(--ink)" }} />
                  </div>
                </div>
                <div
                  className="text-center font-mono-tech text-[0.55rem] leading-relaxed uppercase tracking-widest whitespace-pre-line"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {card.tagline}
                </div>
              </>
            );
            const content = (
              <div
                className="vd-spiral-card px-5 pt-3 pb-4"
                data-interactive={interactive ? "true" : "false"}
                style={{ width: 196, willChange: "transform, opacity" }}
              >
                {inner}
              </div>
            );
            return interactive ? (
              <Link
                key={i}
                href={card.href as string}
                aria-label={card.label}
                className="vd-spiral-card-wrap"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transformStyle: "preserve-3d",
                  willChange: "transform, opacity",
                }}
              >
                {content}
              </Link>
            ) : (
              <div
                key={i}
                aria-hidden
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transformStyle: "preserve-3d",
                  willChange: "transform, opacity",
                }}
              >
                {content}
              </div>
            );
          })}
        </div>

        {/* Scroll hint — bottom pill */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div
            className="px-4 py-2 rounded-full flex items-center gap-2"
            style={{
              background: "rgba(255,255,255,0.78)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(10,10,10,0.08)",
              boxShadow: "0 2px 8px rgba(10,10,10,0.06)",
            }}
          >
            <span className="font-mono-tech text-[0.6rem] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
              Scroll to orbit
            </span>
            <span className="w-1 h-1 rounded-full" style={{ background: "var(--orange)" }} />
          </div>
        </div>
      </div>
    </section>
  );
}
