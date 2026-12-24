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

const RING_RADIUS       = 340;   // smaller — cards hug the model
const HELIX_PITCH       = 48;    // vertical step per card index
const CLIMB_DISTANCE    = 260;
const TOTAL_ROTATION    = Math.PI * 1.6;
const FRONT_THRESHOLD   = 0.48;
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
          scale   = 0.7;
        } else {
          const k = (front - FRONT_THRESHOLD) / (1 - FRONT_THRESHOLD);
          opacity = 0.45 + k * 0.55;
          scale   = 0.88 + k * 0.12;
        }
        el.style.transform     = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) scale(${scale})`;
        el.style.opacity       = String(opacity);
        el.style.zIndex        = String(Math.round(front * 100));
        el.style.pointerEvents = opacity < 0.1 ? "none" : "auto";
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
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 100);
    // Closer camera so the vehicle is the hero of the composition
    camera.position.set(0, 0.6, 6.2);
    camera.lookAt(0, -0.25, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // ─── PMREM environment IBL ────────────────────────────────────
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // ─── Studio lights ────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.8);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far  = 20;
    key.shadow.camera.left   = -3;
    key.shadow.camera.right  =  3;
    key.shadow.camera.top    =  3;
    key.shadow.camera.bottom = -3;
    key.shadow.bias = -0.0003;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 1.0);
    fill.position.set(-6, 3, 4);
    scene.add(fill);
    const rim  = new THREE.DirectionalLight(0xff4f00, 1.8);
    rim.position.set(-4, 2, -6);
    scene.add(rim);

    // ─── Shadow: real receive-shadow floor + painted soft blob ────
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.22 });
    const floor    = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.82;
    floor.receiveShadow = true;
    scene.add(floor);

    // Extra soft "contact shadow" blob directly under the car (radial gradient canvas)
    const blobCanvas = document.createElement("canvas");
    blobCanvas.width = blobCanvas.height = 512;
    const bctx = blobCanvas.getContext("2d")!;
    const grad = bctx.createRadialGradient(256, 256, 20, 256, 256, 240);
    grad.addColorStop(0, "rgba(10,10,10,0.55)");
    grad.addColorStop(0.5, "rgba(10,10,10,0.18)");
    grad.addColorStop(1, "rgba(10,10,10,0)");
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 512, 512);
    const blobTex = new THREE.CanvasTexture(blobCanvas);
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.1), blobMat);
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.81;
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
          mesh.castShadow = true;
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
        const scale  = 2.8 / maxDim;
        obj.position.sub(center);
        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        wrap.position.y = -0.1;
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
        <div
          ref={spiralLayerRef}
          className="vd-spiral-root"
          style={{ top: "56%", left: "50%", width: 0, height: 0, zIndex: 20 }}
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
