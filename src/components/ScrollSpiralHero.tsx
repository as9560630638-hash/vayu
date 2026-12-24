"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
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

const RING_RADIUS       = 484;   // +10% spacing per request
const HELIX_PITCH       = 24;    // +10% spacing
const CLIMB_DISTANCE    = 420;   // slinky PHYSICALLY CLIMBS up by this many px per full scroll
const TOTAL_ROTATION    = Math.PI * 2;
const WHEEL_SENSITIVITY = 1400;
// Starting angular offset — picks which card index sits at front-center on
// mount. We center on i=5 (middle of the helix) so visible cards are at
// balanced vertical positions around the viewport center, instead of all on
// the low-baseY half (which pushed them off-screen bottom).
// Formula: offset = π/2 − (center_i / n) · 2π  →  puts card `center_i` at angle π/2.
const CARDS_PER_HELIX    = 11;
const INITIAL_CENTER_IDX = 5;
const INITIAL_RING_OFFSET =
  Math.PI / 2 - (INITIAL_CENTER_IDX / CARDS_PER_HELIX) * Math.PI * 2;

// ─── Inline card renderer — one shell used for both layers ─────────────
function SpiralCardShell({
  card, interactive,
}: {
  card: SpiralCardDef;
  interactive: boolean;
}) {
  const Icon = ICONS[card.icon] ?? CircleDot;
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

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef    = useRef<HTMLDivElement | null>(null);
  const canvasHostRef   = useRef<HTMLDivElement | null>(null);
  const spiralLayerRef  = useRef<HTMLDivElement | null>(null);   // FRONT layer (above canvas)
  const backLayerRef    = useRef<HTMLDivElement | null>(null);   // BACK layer (below canvas)
  const modelWrapRef    = useRef<THREE.Object3D | null>(null);
  const rotationRef     = useRef(0);
  const progressRef     = useRef(0);

  // ─── Wheel → rotation (scroll-jacked while at top) ─────────────
  useEffect(() => {
    const applyCardTransforms = () => {
      const theta  = rotationRef.current;
      // The whole slinky PHYSICALLY CLIMBS UP as scroll progresses, instead of
      // just rotating in place. Scroll 0 → cards under car; scroll 1 → cards above.
      const climbY = -(progressRef.current * CLIMB_DISTANCE);
      const front  = spiralLayerRef.current;
      const back   = backLayerRef.current;
      if (!front || !back) return;
      const n = cards.length;
      const frontNodes = front.children;
      const backNodes  = back.children;

      for (let i = 0; i < n; i++) {
        const baseAngle = (i / n) * Math.PI * 2;
        const baseY = -((i - (n - 1) / 2) * HELIX_PITCH);
        const angle = baseAngle + theta + INITIAL_RING_OFFSET;
        const x = Math.cos(angle) * RING_RADIUS;
        const z = Math.sin(angle) * RING_RADIUS;
        const y = baseY + climbY;   // helix height + global climb
        const nz = z / RING_RADIUS;
        const billboardY = Math.PI / 2 - angle;
        const transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateY(${billboardY}rad)`;

        const frontEl = frontNodes[i] as HTMLElement | undefined;
        const backEl  = backNodes[i]  as HTMLElement | undefined;

        // Smoother bands — reduce the hidden gap between back & front layers
        const FRONT_MIN = 0.08;
        const BACK_MIN  = -0.08;

        if (frontEl) {
          frontEl.style.transform = transform;
          if (nz > FRONT_MIN) {
            const k = (nz - FRONT_MIN) / (1 - FRONT_MIN); // 0..1
            frontEl.style.opacity       = String(0.65 + k * 0.35);
            frontEl.style.filter        = "none";
            frontEl.style.pointerEvents = nz > 0.4 ? "auto" : "none";
          } else {
            frontEl.style.opacity       = "0";
            frontEl.style.pointerEvents = "none";
          }
        }
        if (backEl) {
          backEl.style.transform = transform;
          if (nz < BACK_MIN) {
            const k = (BACK_MIN - nz) / (1 + BACK_MIN); // 0..1 as nz goes from BACK_MIN→-1
            backEl.style.opacity       = String(0.32 - k * 0.14);
            backEl.style.filter        = `blur(${1 + k * 1.4}px)`;
            backEl.style.pointerEvents = "none";
          } else {
            backEl.style.opacity       = "0";
            backEl.style.pointerEvents = "none";
          }
        }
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

    // ─── Floor + soft marble-like reflection ───────────────────
    // Big warm floor disc — stays visible everywhere so the "ground" reads WHITE,
    // never black, even where the reflector shows nothing above.
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf2f0ea,
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.3,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    scene.add(floor);

    // Soft reflector just above — LOW resolution for a marble/tile blur look
    // (instead of a sharp mirror). Low opacity so the warm floor shows through.
    const reflector = new Reflector(
      new THREE.CircleGeometry(3.6, 64),
      {
        textureWidth: 256,    // deliberately low = natural blur
        textureHeight: 256,
        color: 0xbbb8b0,      // warm multiplier, not a dim gray
        clipBias: 0.003,
      }
    );
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = -0.555;  // just above floor, pulled HIGHER per request
    (reflector.material as THREE.Material).transparent = true;
    (reflector.material as THREE.Material).opacity = 0.32;
    (reflector.material as THREE.Material).depthWrite = false;
    scene.add(reflector);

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
    blob.position.y = -0.545; // matches new floor+reflector height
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
        const scale  = 2.51 / maxDim;  // -5% more from 2.64
        obj.position.sub(center);
        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        wrap.position.y = 0.18;  // push the car up a bit
        wrap.rotation.y = Math.PI * 0.75; // front-right 3/4 hero angle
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
        modelWrapRef.current.rotation.y = Math.PI * 0.75 + rotationRef.current;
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
        {/* ── Wordmark: VAYU left-aligned above DRIFTERS, slightly smaller ── */}
        <div
          className="absolute left-0 right-0 flex justify-center pointer-events-none z-0"
          style={{ top: "9%" }}
        >
          {/* Inline-block so the inner column sizes itself to DRIFTERS width.
              VAYU is absolute-positioned inside, pinned to the LEFT edge of
              DRIFTERS instead of being centered over it. */}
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

        {/* ── BACK layer — cards behind the car, UNDER the canvas ── */}
        <div
          ref={backLayerRef}
          className="vd-spiral-root"
          style={{ top: "72%", left: "50%", width: 0, height: 0, zIndex: 1 }}
          aria-hidden
        >
          {cards.map((card, i) => (
            <SpiralCardShell key={`back-${i}`} card={card} interactive={false} />
          ))}
        </div>

        {/* ── Three.js canvas (opaque car pixels occlude the back layer) ── */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full"
          style={{ zIndex: 10 }}
          aria-label="Interactive 3D vehicle model"
        />

        {/* ── FRONT layer — cards in front of the car, ABOVE the canvas ── */}
        <div
          ref={spiralLayerRef}
          className="vd-spiral-root"
          style={{ top: "72%", left: "50%", width: 0, height: 0, zIndex: 20 }}
        >
          {cards.map((card, i) => (
            <SpiralCardShell key={`front-${i}`} card={card} interactive />
          ))}
        </div>
      </div>
    </section>
  );
}
