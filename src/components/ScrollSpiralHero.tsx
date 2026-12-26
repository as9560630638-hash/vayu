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
   Vayu Drifters — HELIX V4
   Approach: WebGL depth-sort placeholder planes + HTML cards projected on top.

   • A THREE.Group ("helixGroup") holds N near-invisible PlaneGeometry meshes
     (opacity ~0.001) that still write to the depth buffer. Those planes give
     the renderer a true 3D depth-sort against the car model — so when a plane
     passes behind the car, its camera-space Z genuinely sits behind the car's
     camera-space Z, and we hide/fade the matching HTML card accordingly.

   • After each render pass we project every plane's world position into
     viewport pixels and translate3d the matching HTML card there.

   • CRITICAL: car sits at the CENTER of the helix. We measure the car's
     bounding sphere after the GLB loads, then set
       HELIX_RADIUS = carRadius × 1.6
     so the cards orbit at a comfortable distance outside the silhouette.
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

/* ─── Helix geometry (world units) ────────────────────────────────────────
   Camera FOV 25° at z=6 ⇒ visible world-width at origin ≈ 2 × 6 × tan(12.5°)
                                                        ≈ 2.66 units.
   The car scales to ~2.6 max-dim, so a tight "car radius" comes out ~1.1.
   A 1.6× multiplier gives orbit radius ~1.75 — plenty of clearance, still
   inside the viewport.
   HELIX_RADIUS is the FALLBACK used before the GLB arrives; once the car
   loads we overwrite it with carRadius × 1.6.                           */
const INITIAL_HELIX_RADIUS = 1.75;
const HELIX_RADIUS_MULT    = 1.6;
const HELIX_HEIGHT         = 0.3;
const HELIX_TURNS          = 1;
const HELIX_Y_OFFSET       = -0.25;
const CARD_PLANE_W         = 1.3;
const CARD_PLANE_H         = 1.7;
const TOTAL_ROTATIONS      = 1.4;
const WHEEL_SENSITIVITY    = 1400;
const BASE_SCALE           = 1.0;

export default function ScrollSpiralHeroV4({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef  = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const spiralRef     = useRef<HTMLDivElement | null>(null);
  const cardRefs      = useRef<Array<HTMLDivElement | HTMLAnchorElement | null>>([]);
  const modelWrapRef  = useRef<THREE.Object3D | null>(null);
  const helixGroupRef = useRef<THREE.Group | null>(null);
  const planesRef     = useRef<THREE.Mesh[]>([]);
  const cameraRef     = useRef<THREE.PerspectiveCamera | null>(null);
  const helixRadiusRef = useRef<number>(INITIAL_HELIX_RADIUS);
  const hostSizeRef   = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const progressRef   = useRef(0);
  const rotationRef   = useRef(0);

  /* ─── Scroll handlers ───────────────────────────────────────────────── */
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

  /* ─── Three.js scene + depth-sort planes + HTML projection ─────────── */
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;
    hostSizeRef.current = { w, h };

    const scene  = new THREE.Scene();
    // FOV 25° at z=6 — per V4 brief
    const camera = new THREE.PerspectiveCamera(25, w / h, 0.1, 100);
    camera.position.set(0, 0.55, 6);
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

    /* Lights — preserved from current implementation */
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const key  = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 6);   scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeedd, 0.9); fill.position.set(-6, 3, 4); scene.add(fill);
    const rimL = new THREE.DirectionalLight(0xff4f00, 2.4); rimL.position.set(-5, 2,-5); scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0xff6520, 1.6); rimR.position.set(6, 1.5,-3);scene.add(rimR);
    const under= new THREE.PointLight(0xff4f00, 2.2, 6, 2); under.position.set(0,-0.5,1.4);scene.add(under);

    /* Floor disc */
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf2f0ea, roughness: 0.92, metalness: 0, envMapIntensity: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    scene.add(floor);

    /* Painted contact-shadow blob */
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

    /* ─── Helix: NEAR-INVISIBLE DEPTH-WRITING PLANES in a rotating group ─
       Each plane is a 1.3 × 1.7 world-unit quad using MeshBasicMaterial
       with opacity 0.001 — essentially transparent to the eye but still
       contributes to the depth buffer so the WebGL depth-sort does real
       3D occlusion against the car. HTML cards piggyback on these.      */
    const n = cards.length;
    const helixGroup = new THREE.Group();
    helixGroup.position.y = HELIX_Y_OFFSET;
    scene.add(helixGroup);
    helixGroupRef.current = helixGroup;

    const layoutPlanes = (radius: number) => {
      for (let i = 0; i < planesRef.current.length; i++) {
        const t = (i / n) * Math.PI * 2 * HELIX_TURNS;
        const yNorm = (i / Math.max(1, n - 1)) - 0.5;
        const p = planesRef.current[i];
        p.position.set(
          radius * Math.cos(t),
          yNorm * HELIX_HEIGHT,
          radius * Math.sin(t),
        );
      }
    };

    const planes: THREE.Mesh[] = [];
    for (let i = 0; i < n; i++) {
      const planeGeo = new THREE.PlaneGeometry(CARD_PLANE_W, CARD_PLANE_H);
      const planeMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.001,
        depthWrite: true,  // the whole point of V4 — write depth
        depthTest: true,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(planeGeo, planeMat);
      helixGroup.add(mesh);
      planes.push(mesh);
    }
    planesRef.current = planes;
    layoutPlanes(INITIAL_HELIX_RADIUS);

    /* GLB load — car sits at the CENTER of the helix.
       After it arrives, measure its bounding sphere and rescale
       HELIX_RADIUS = carRadius × 1.6 so cards orbit outside the
       silhouette. */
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

        // Measure scaled bounding sphere ⇒ pick radius = r × 1.6
        const sphere = new THREE.Sphere();
        new THREE.Box3().setFromObject(wrap).getBoundingSphere(sphere);
        const carRadius = sphere.radius;
        // Clamp to stay roughly inside the viewport (≈ 2.66 world-wide at z=6)
        const dynamicRadius = Math.min(
          2.0,
          Math.max(1.4, carRadius * HELIX_RADIUS_MULT),
        );
        helixRadiusRef.current = dynamicRadius;
        layoutPlanes(dynamicRadius);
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

      let carZ = 0;
      let carDepthHalf = 0.9;
      if (modelWrapRef.current) {
        modelWrapRef.current.getWorldPosition(carWorldPos);
        carCamSpace.copy(carWorldPos).applyMatrix4(cam.matrixWorldInverse);
        carZ = carCamSpace.z;
        const bbox = new THREE.Box3().setFromObject(modelWrapRef.current);
        const bsz = new THREE.Vector3(); bbox.getSize(bsz);
        carDepthHalf = Math.max(bsz.x, bsz.z) * 0.5;
      }

      const centerX = pw / 2;
      const centerY = ph / 2;

      for (let i = 0; i < planesRef.current.length; i++) {
        const plane = planesRef.current[i];
        const el = cardRefs.current[i];
        if (!el) continue;

        // Billboard: face camera every frame
        plane.getWorldPosition(vec);
        plane.lookAt(cam.position);

        // Camera-space Z for occlusion signal
        cardCamSpace.copy(vec).applyMatrix4(cam.matrixWorldInverse);
        const cardZ = cardCamSpace.z;

        // NDC via projection
        vec.project(cam);

        if (vec.z >= 1 || vec.z <= -1) {
          el.style.visibility = "hidden";
          continue;
        }

        const px = centerX + vec.x * centerX;
        const py = centerY - vec.y * centerY;

        const perspScale = BASE_SCALE * (1.0 / (1.0 + 0.9 * vec.z));
        const clampedScale = Math.max(0.35, Math.min(1.25, perspScale));

        // Occlusion: plane's camera-space Z vs car's — depth buffer handles
        // the actual WebGL occlusion; this just drives the HTML opacity.
        const behindCar = cardZ < carZ - carDepthHalf;
        const occlusionAlpha = behindCar ? 0.42 : 1.0;
        const depthZ = Math.round(30 + Math.min(10, Math.max(-10, -cardZ - 4.5)));

        // Y-fade below ~22% viewport (where DRIFTERS wordmark ends)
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

      if (helixGroupRef.current) {
        helixGroupRef.current.rotation.y = rotationRef.current;
      }
      // Counter-rotate car by same angle (orbit cards around a visually
      // stable car body while the orbit ring itself rotates).
      if (modelWrapRef.current) {
        modelWrapRef.current.rotation.y = -Math.PI * 0.75 - rotationRef.current;
      }

      renderer.render(scene, camera);
      projectCards();
    };
    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      // dispose plane geometries + materials
      for (const p of planesRef.current) {
        p.geometry.dispose();
        (p.material as THREE.Material).dispose();
      }
      planesRef.current = [];
      pmrem.dispose();
      renderer.dispose();
      host.innerHTML = "";
    };
  }, [cards.length, modelUrl]);

  /* ─── Markup ─────────────────────────────────────────────────────────── */
  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden vd-spiral-stage"
      style={{ height: "100vh", background: "transparent" }}
    >
      <div className="relative w-full h-full overflow-hidden">
        {/* Wordmark */}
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

        {/* Scaled unit wrapper */}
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
            style={{ zIndex: 10 }}
          />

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

/* ─── Card shell (unchanged from V3) ────────────────────────────────────── */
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
