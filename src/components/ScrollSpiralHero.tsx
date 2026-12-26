"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CSS3DRenderer,
  CSS3DObject,
} from "three/examples/jsm/renderers/CSS3DRenderer.js";
import {
  CircleDot, Gauge, Plus, Hexagon, Cog, Wind, Flame, Trophy,
  Layers, UserPlus, Circle, Clock,
} from "lucide-react";
import { createRoot, type Root } from "react-dom/client";

/* ══════════════════════════════════════════════════════════════════════════
   Vayu Drifters — HELIX VARIANT 2 (real CSS3DRenderer integrated)

   The car sits at the CENTER of a true helix in 3D world space.
   Cards orbit AROUND the car at HELIX_RADIUS = car_bounding_radius × 1.6,
   so they never overlap the car's body.

   Two renderers share one camera:
     1. WebGLRenderer   → car GLB, floor, shadow blob. z-index 10.
     2. CSS3DRenderer   → cards as real CSS3DObjects. z-index 1 (behind canvas).

   Because the CSS root sits BELOW the WebGL canvas in DOM order, opaque
   car pixels naturally occlude back-side cards. No JS depth-sort needed.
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

/* ─── Helix geometry (Three.js world units) ────────────────────────────────
   HELIX_RADIUS is computed at runtime from the car's bounding sphere
   (car_radius × 1.6). These are fallback / shape params only. */
const HELIX_HEIGHT       = 0.35;
const HELIX_TURNS        = 1;
const HELIX_Y_OFFSET     = -0.15;
const TOTAL_ROTATIONS    = 1.4;
const WHEEL_SENSITIVITY  = 1400;
/* Counter-scale: 1 world unit ≈ (1 / 0.0045) = ~222 CSS px.
   A 150 px card becomes ~0.675 world units wide — fits neatly on the ring. */
const CSS_WORLD_SCALE    = 0.0045;
const FALLBACK_RADIUS    = 1.9;

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef   = useRef<HTMLDivElement | null>(null);
  const canvasHostRef  = useRef<HTMLDivElement | null>(null);
  const css3dHostRef   = useRef<HTMLDivElement | null>(null);
  const cardRootsRef   = useRef<Array<Root | null>>([]);
  const cardNodesRef   = useRef<Array<HTMLDivElement | null>>([]);
  const modelWrapRef   = useRef<THREE.Object3D | null>(null);
  const helixGroupRef  = useRef<THREE.Group | null>(null);
  const cssObjectsRef  = useRef<CSS3DObject[]>([]);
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

  /* ─── Three.js scene + CSS3DRenderer helix ────────────────────────── */
  useEffect(() => {
    const canvasHost = canvasHostRef.current;
    const cssHost    = css3dHostRef.current;
    if (!canvasHost || !cssHost) return;
    let cancelled = false;
    let animId = 0;

    const w = canvasHost.clientWidth  || 800;
    const h = canvasHost.clientHeight || 600;

    /* ── Camera (shared by both renderers) ── */
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 100);
    // Pulled back to z=6.0 so wider orbit + car both fit at 28° FOV.
    camera.position.set(0, 0.55, 6.0);
    camera.lookAt(0, -0.15, 0);

    /* ── WebGL renderer (car + floor) ── */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    canvasHost.innerHTML = "";
    canvasHost.appendChild(renderer.domElement);

    /* ── CSS3D renderer (cards) ── */
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(w, h);
    cssRenderer.domElement.style.position = "absolute";
    cssRenderer.domElement.style.top = "0";
    cssRenderer.domElement.style.left = "0";
    cssRenderer.domElement.style.width = "100%";
    cssRenderer.domElement.style.height = "100%";
    cssRenderer.domElement.style.pointerEvents = "none";
    // White gradient fade below DRIFTERS wordmark — applied to the CSS3D
    // ROOT so it propagates through matrix3d children correctly.
    cssRenderer.domElement.style.setProperty(
      "mask-image",
      "linear-gradient(to bottom, transparent 10%, black 25%)",
    );
    cssRenderer.domElement.style.setProperty(
      "-webkit-mask-image",
      "linear-gradient(to bottom, transparent 10%, black 25%)",
    );
    cssHost.innerHTML = "";
    cssHost.appendChild(cssRenderer.domElement);

    /* ── Environment + lights ── */
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* ── Floor disc ── */
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf2f0ea, roughness: 0.92, metalness: 0, envMapIntensity: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    scene.add(floor);

    /* ── Painted contact shadow ── */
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

    /* ── Helix group (will be populated with CSS3DObjects after car loads) ── */
    const helixGroup = new THREE.Group();
    helixGroup.position.y = HELIX_Y_OFFSET;
    scene.add(helixGroup);
    helixGroupRef.current = helixGroup;

    /* ── Build helix at a given radius ── */
    const buildHelix = (radius: number) => {
      // Clear any existing objects
      for (const o of cssObjectsRef.current) {
        helixGroup.remove(o);
      }
      cssObjectsRef.current = [];

      const n = cards.length;
      for (let i = 0; i < n; i++) {
        const node = cardNodesRef.current[i];
        if (!node) continue;
        const t = (i / n) * Math.PI * 2 * HELIX_TURNS;
        const yNorm = (i / Math.max(1, n - 1)) - 0.5;
        const obj = new CSS3DObject(node);
        obj.position.set(
          radius * Math.cos(t),
          yNorm * HELIX_HEIGHT,
          radius * Math.sin(t),
        );
        // Billboard-ish: face outward from Y axis so text is readable
        obj.rotation.y = t + Math.PI / 2;
        // Counter-scale CSS px → world units
        obj.scale.setScalar(CSS_WORLD_SCALE);
        helixGroup.add(obj);
        cssObjectsRef.current.push(obj);
      }
    };

    // Build with fallback radius first — real radius replaces this once GLB loads
    buildHelix(FALLBACK_RADIUS);

    /* ── GLB load ── */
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

        /* ── Measure car's bounding sphere AFTER transforms applied ── */
        const scaledBox = new THREE.Box3().setFromObject(wrap);
        const sphere = new THREE.Sphere();
        scaledBox.getBoundingSphere(sphere);
        // Use the horizontal radius (x/z footprint half-diagonal) so the
        // helix wraps around the car's width, not its vertical extent.
        const scaledSize = new THREE.Vector3();
        scaledBox.getSize(scaledSize);
        const horizRadius = Math.sqrt(scaledSize.x * scaledSize.x + scaledSize.z * scaledSize.z) * 0.5;
        const carRadius = Math.max(horizRadius, sphere.radius * 0.75);
        const helixRadius = carRadius * 1.6;

        // Rebuild helix with the correct radius
        buildHelix(helixRadius);
      },
    );

    /* ── Resize ── */
    const onResize = () => {
      const wR = canvasHost.clientWidth, hR = canvasHost.clientHeight;
      if (!wR || !hR) return;
      camera.aspect = wR / hR;
      camera.updateProjectionMatrix();
      renderer.setSize(wR, hR);
      cssRenderer.setSize(wR, hR);
    };
    window.addEventListener("resize", onResize);

    /* ── Animation loop ── */
    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      if (helixGroupRef.current) {
        helixGroupRef.current.rotation.y = rotationRef.current;
      }
      if (modelWrapRef.current) {
        // Counter-rotate so the car stays visually aligned while the ring spins
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 - rotationRef.current;
      }

      renderer.render(scene, camera);
      cssRenderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      pmrem.dispose();
      renderer.dispose();
      canvasHost.innerHTML = "";
      cssHost.innerHTML = "";
    };
  }, [cards.length, modelUrl]);

  /* ─── Mount card DOM nodes + React roots (so CSS3DObject can wrap them) ─ */
  useEffect(() => {
    cardNodesRef.current = cards.map(() => {
      const div = document.createElement("div");
      div.style.pointerEvents = "auto";
      return div;
    });
    cardRootsRef.current = cardNodesRef.current.map((node, i) => {
      if (!node) return null;
      const root = createRoot(node);
      root.render(<SpiralCardShell card={cards[i]} />);
      return root;
    });

    return () => {
      for (const r of cardRootsRef.current) {
        try { r?.unmount(); } catch {}
      }
      cardRootsRef.current = [];
      cardNodesRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards]);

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
          {/* CSS3D host — BELOW canvas in DOM order so opaque car pixels
              naturally occlude back-side cards. */}
          <div
            ref={css3dHostRef}
            className="absolute inset-0 w-full h-full"
            style={{ zIndex: 1, pointerEvents: "none" }}
          />

          {/* WebGL canvas — ABOVE cards in z-index so the car always wins. */}
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
            style={{ zIndex: 10, pointerEvents: "none" }}
          />
        </div>
      </div>
    </section>
  );
}

/* ─── Card shell ─────────────────────────────────────────────────────────── */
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

  // CSS3DRenderer re-parents elements into a transformed subtree. Next.js
  // <Link> prefetch misbehaves there, so use a plain anchor for interactive.
  if (interactive && card.href) {
    return (
      <a
        href={card.href}
        aria-label={card.label}
        style={{ display: "block", textDecoration: "none", color: "inherit" }}
      >
        {inner}
      </a>
    );
  }
  return <div aria-hidden>{inner}</div>;
}
