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
  tagline?: string;   // multi-line spec text under the icon
  href?: string;
  image?: string;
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

const RING_RADIUS       = 440;   // horizontal cylinder radius around the car
const TOTAL_ROTATION    = Math.PI * 2;
const Z_VISIBILITY      = 0.55;
const WHEEL_SENSITIVITY = 1400;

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

  // ─── Wheel → rotation (scroll-jacked while at top) ─────────────
  useEffect(() => {
    const applyCardTransforms = () => {
      const theta = rotationRef.current;
      const layer = spiralLayerRef.current;
      if (!layer) return;
      const nodes = layer.children;
      const n = cards.length;
      for (let i = 0; i < nodes.length && i < n; i++) {
        const el = nodes[i] as HTMLElement;
        // Pure horizontal ring — all cards at same Y, evenly distributed around cylinder
        const baseAngle = (i / n) * Math.PI * 2;
        const angle = baseAngle + theta;
        const x = Math.cos(angle) * RING_RADIUS;
        const z = Math.sin(angle) * RING_RADIUS;
        const nz = z / RING_RADIUS; // -1 (back) to +1 (front)

        // Billboard: card normal points radially outward from cylinder axis
        // Local card faces +Z. rotateY(θ) → normal = (sin θ, 0, cos θ).
        // We want normal = (cos angle, 0, sin angle) → θ = π/2 - angle.
        const billboardY = Math.PI / 2 - angle;

        // Three-tier visibility — BACK cards go BEHIND the car via z-index
        if (nz < -0.25) {
          // Clearly behind the car — dim, blurred, placed UNDER the WebGL canvas
          const dim = Math.max(0, (nz + 0.6) / 0.35); // 0..1 as nz goes from -0.6 to -0.25
          el.style.opacity       = String(0.08 + dim * 0.15);
          el.style.filter        = "blur(2.5px)";
          el.style.pointerEvents = "none";
          el.style.zIndex        = "5";                // < canvas (which sits at 10)
        } else if (nz < Z_VISIBILITY) {
          // Edge / side — half visible, no interaction
          const k = (nz + 0.25) / (Z_VISIBILITY + 0.25);
          el.style.opacity       = String(0.18 + k * 0.4);
          el.style.filter        = `blur(${(1 - k) * 1.5}px)`;
          el.style.pointerEvents = nz > 0.2 ? "auto" : "none";
          el.style.zIndex        = String(20 + Math.round(nz * 20));
        } else {
          // Front — crisp, interactive, above canvas
          const k = (nz - Z_VISIBILITY) / (1 - Z_VISIBILITY);
          el.style.opacity       = String(0.55 + k * 0.45);
          el.style.filter        = "none";
          el.style.pointerEvents = "auto";
          el.style.zIndex        = String(100 + Math.round(k * 50));
        }
        el.style.transform = `translate(-50%, -50%) translate3d(${x}px, 0px, ${z}px) rotateY(${billboardY}rad)`;
      }
    };
    applyCardTransforms();

    const onWheel = (e: WheelEvent) => {
      if (window.scrollY > 4) return;
      const delta = e.deltaY;
      const next  = progressRef.current + delta / WHEEL_SENSITIVITY;
      if (delta > 0 && progressRef.current >= 1) return;
      if (delta < 0 && progressRef.current <= 0) return;
      e.preventDefault();
      progressRef.current = Math.max(0, Math.min(1, next));
      rotationRef.current = progressRef.current * TOTAL_ROTATION;
      applyCardTransforms();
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

  // ─── Three.js scene — large model, real soft shadow ──────────────
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 100);
    camera.position.set(0, 0.55, 4.5);  // closer — car becomes the hero (40–50% viewport)
    camera.lookAt(0, -0.15, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.shadowMap.enabled = false; // using painted contact shadow instead
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // ─── PMREM environment IBL ────────────────────────────────────
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // ─── Studio lights — warm key + ORANGE RIM GLOWS ──────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(5, 9, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9);
    fill.position.set(-6, 3, 4);
    scene.add(fill);
    // Two orange rim lights — one back-left, one front-right — for racing hot-metal glow
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4);
    rimL.position.set(-5, 2, -5);
    scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6);
    rimR.position.set(6, 1.5, -3);
    scene.add(rimR);
    // Warm orange point glow near the floor — bounces up onto the car underside
    const underGlow = new THREE.PointLight(0xff4f00, 2.2, 6, 2);
    underGlow.position.set(0, -0.5, 1.4);
    scene.add(underGlow);

    // ─── Floor ──────────────────────────────────────────────────
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xefede6,   // matches page bg
      roughness: 0.78,
      metalness: 0.05,
      envMapIntensity: 0.4,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(5.5, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.82;
    scene.add(floor);

    // ─── Shadow: soft painted blob on top of floor ─────────────
    const blobCanvas = document.createElement("canvas");
    blobCanvas.width = blobCanvas.height = 512;
    const bctx = blobCanvas.getContext("2d")!;
    // Ellipse-shaped soft shadow (flatter horizontally — matches car silhouette)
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
    blob.position.y = -0.805;
    scene.add(blob);

    // ─── Load GLB ─────────────────────────────────────────────────
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) return;
        const obj = gltf.scene;

        obj.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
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

        // ─── MUCH LARGER model — fits ~65% viewport width ─────────
        const box    = new THREE.Box3().setFromObject(obj);
        const size   = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale  = 2.64 / maxDim;  // -20% from 3.3
        obj.position.sub(center);
        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        wrap.position.y = -0.1;
        wrap.rotation.y = -Math.PI / 4; // classic 3/4 hero angle
        scene.add(wrap);
        modelWrapRef.current = wrap;
      },
      undefined,
      () => {
        const geo = new THREE.SphereGeometry(1, 48, 48);
        const mat = new THREE.MeshStandardMaterial({
          color: 0x151515, metalness: 1, roughness: 0.15, envMapIntensity: 1.5,
        });
        const sphere = new THREE.Mesh(geo, mat);
        sphere.castShadow = true;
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
        modelWrapRef.current.rotation.y = -Math.PI / 4 + rotationRef.current;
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
        {/* ── Wordmark: VAYU small above, DRIFTERS pixel moderate ── */}
        <div
          className="absolute left-0 right-0 flex flex-col items-center pointer-events-none z-0 text-center"
          style={{ top: "9%" }}
        >
          <div
            className="vd-wordmark-thin mb-1"
            style={{ fontSize: "clamp(0.85rem,1.4vw,1.15rem)" }}
          >
            {wordmarkTop}
            <span className="vd-pixel-dots" />
          </div>
          <div
            className="vd-wordmark-pixel"
            style={{ fontSize: "clamp(2.4rem,7.5vw,5.8rem)", lineHeight: 0.92 }}
          >
            {wordmarkPixel}
          </div>
        </div>

        {/* ── Three.js canvas ── */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full z-10"
          aria-label="Interactive 3D vehicle model"
        />

        {/* ── Liquid-glass spiral card ring ── */}
        {/* Note: NO z-index on spiral-root → children's per-card z-index competes
            directly with the canvas layer, so back cards can render behind the car */}
        <div
          ref={spiralLayerRef}
          className="vd-spiral-root"
          style={{ top: "66%", left: "50%", width: 0, height: 0 }}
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
                  <Icon className="w-[20px] h-[20px]" strokeWidth={1.75} style={{ color: "var(--ink)" }} />
                </div>
                {card.tagline && (
                  <div className="vd-lg-card-tagline">
                    {card.tagline}
                  </div>
                )}
              </div>
            );
            return interactive ? (
              <Link
                key={i}
                href={card.href as string}
                aria-label={card.label}
                style={{
                  position: "absolute",
                  top: "0", left: "0",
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
                  top: "0", left: "0",
                  transformStyle: "preserve-3d",
                  willChange: "transform, opacity",
                }}
              >
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
