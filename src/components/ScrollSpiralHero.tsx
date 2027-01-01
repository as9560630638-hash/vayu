"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CSS3DRenderer, CSS3DObject } from "three/examples/jsm/renderers/CSS3DRenderer.js";
import {
  CircleDot, Gauge, Plus, Hexagon, Cog, Wind, Flame, Trophy,
  Layers, UserPlus, Circle, Clock,
} from "lucide-react";

/* ══════════════════════════════════════════════════════════════════════════
   Vayu Drifters — HELIX v7 (TWO-LAYER TRUE OCCLUSION)

   Architecture per COLLAB.md + helix-explainer rules:

   · Scene stack (DOM order defines visual z):
       back-CSS3DRenderer   zIndex 1    (below WebGL)
       WebGL canvas         zIndex 10   (car + floor + shadow, alpha:true)
       front-CSS3DRenderer  zIndex 20   (above WebGL)

   · Each bead has TWO CSS3DObjects (one per scene). Back copy is only
     visible when nz = sin(angle) < 0; front copy only when nz >= 0.
     Where the back card overlaps the opaque car pixels, the browser hides
     it naturally — TRUE depth occlusion, no manual masking, no fading.

   · Beads added DIRECTLY to each scene (no transform group — per explainer).
   · COUPLING = 1.0, dLift = dAngle · PITCH/(2π) — the screw illusion.
   · Per-bead seamless wrap when |wy| > H/2 via initY[i] ±= H.

   · Vayu scene unchanged: camera (0,0.55,4.5) FOV 28, car scale 2.625/maxDim,
     lights, floor, shadow blob, wordmark, scale(0.9) wrapper.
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

/* Helix params tuned for Vayu camera + reference composition.
   REVS=3 provides buffer for the screw-illusion wrap, but VISIBLE_HALF
   limits the visible band to just ONE ring height (matches reference). */
const HELIX_R            = 1.4;        // tighter ring — cards closer to camera, appear bigger
const HELIX_PITCH        = 0.4;
const HELIX_BPR          = 11;
const HELIX_REVS         = 3;
const HELIX_TOTAL        = HELIX_BPR * HELIX_REVS;      // 33 beads
const HELIX_H            = HELIX_PITCH * HELIX_REVS;    // 1.2 — wrap period
const HELIX_Y_OFFSET     = -0.28;                        // wheel/tire level — car's silhouette occludes back cards
const COUPLING           = 1.0;
const CARD_SCALE_3D      = 0.002;                        // bumped — matches ~180px card width in reference
// Only beads within ±VISIBLE_HALF of the ring center are rendered.
// = PITCH/2 gives exactly 1 ring visible at a time; beads outside wrap
// invisibly in the buffer so the "one enters, one leaves" illusion works.
const VISIBLE_HALF       = HELIX_PITCH / 2;

/* Scroll-jack tuning */
const TOTAL_ROTATIONS   = 2.0;
const WHEEL_SENSITIVITY = 1400;

export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef   = useRef<HTMLDivElement | null>(null);
  const canvasHostRef  = useRef<HTMLDivElement | null>(null);
  const cssBackRef     = useRef<HTMLDivElement | null>(null);
  const cssFrontRef    = useRef<HTMLDivElement | null>(null);
  const modelWrapRef   = useRef<THREE.Object3D | null>(null);
  const progressRef    = useRef(0);
  const rotationRef    = useRef(0);

  /* Scroll-jack */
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

  /* Three.js scene + two-layer CSS3D helix */
  useEffect(() => {
    const host      = canvasHostRef.current;
    const cssBack   = cssBackRef.current;
    const cssFront  = cssFrontRef.current;
    if (!host || !cssBack || !cssFront) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth  || 800;
    const h = host.clientHeight || 600;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 100);
    camera.position.set(0, 0.55, 4.5);
    camera.lookAt(0, -0.15, 0);

    /* WebGL renderer — car/floor/shadow. alpha:true so transparent outside geometry. */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    /* Two CSS3DRenderers sharing the same camera */
    const sceneBack  = new THREE.Scene();
    const sceneFront = new THREE.Scene();
    const rBack  = new CSS3DRenderer();
    const rFront = new CSS3DRenderer();
    rBack.setSize(w, h);
    rFront.setSize(w, h);
    cssBack.innerHTML = "";
    cssFront.innerHTML = "";
    cssBack.appendChild(rBack.domElement);
    cssFront.appendChild(rFront.domElement);

    /* Balanced charcoal automotive studio env + multi-directional key/fill/rim lighting */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studioEnv = new THREE.Scene();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const roomShellMat = new THREE.MeshBasicMaterial({ color: 0x1e2027, side: THREE.BackSide });
    const roomShell = new THREE.Mesh(boxGeo, roomShellMat);
    roomShell.scale.set(28, 20, 28);
    studioEnv.add(roomShell);
    const addStudioStrip = (
      hex: number,
      intensity: number,
      pos: [number, number, number],
      scl: [number, number, number],
    ) => {
      const m = new THREE.MeshLambertMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: intensity });
      const mesh = new THREE.Mesh(boxGeo, m);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.scale.set(scl[0], scl[1], scl[2]);
      studioEnv.add(mesh);
      return m;
    };
    const stripMats = [
      addStudioStrip(0xffffff, 3.2, [0.2, 9.5, 1.2], [11.0, 0.2, 2.2]),
      addStudioStrip(0xf1f5f9, 2.0, [-4.0, 3.8, 9.5], [7.5, 3.0, 0.2]),
      addStudioStrip(0xf8fafc, 1.8, [9.5, 3.5, 2.5], [0.2, 3.0, 9.0]),
      addStudioStrip(0xe2e8f0, 1.8, [-9.5, 4.0, -3.0], [0.2, 3.0, 8.5]),
      addStudioStrip(0xff5a1f, 1.7, [7.0, 2.5, -8.5], [4.5, 1.8, 0.2]),
    ];
    const envRT = pmrem.fromScene(studioEnv, 0.04);
    scene.environment = envRT.texture;
    boxGeo.dispose();
    roomShellMat.dispose();
    stripMats.forEach((m) => m.dispose());
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x3f4149, 0.68));
    const key       = new THREE.DirectionalLight(0xffffff, 2.0);  key.position.set(4, 9, 6);        scene.add(key);
    const frontFill = new THREE.DirectionalLight(0xf8fafc, 1.25); frontFill.position.set(-2.5, 2.2, 8.5); scene.add(frontFill);
    const sideL     = new THREE.DirectionalLight(0xeef2ff, 1.05); sideL.position.set(-8, 3.2, 3);    scene.add(sideL);
    const sideR     = new THREE.DirectionalLight(0xf1f5f9, 1.05); sideR.position.set(8, 3.5, 3);     scene.add(sideR);
    const backFill  = new THREE.DirectionalLight(0xe2e8f0, 0.85); backFill.position.set(-4.5, 4.2, -6.5); scene.add(backFill);
    const rearRim   = new THREE.DirectionalLight(0xff5a1f, 1.05); rearRim.position.set(4, 2.8, -6.5); scene.add(rearRim);

    /* Floor removed — was clipping card edges + overlapping back cards.
       The warm page background (#efede6) now reads through cleanly. */

    /* Painted contact shadow (kept — just a soft blob under the car) */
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

    /* GLB — unchanged */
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
            const matName = (m.name || "").toLowerCase();
            const meshName = (mesh.name || "").toLowerCase();

            // Rich graphite-black fairing, readable vulcanized rubber tires, charcoal bucket seat, and gleaming alloy hubs/frame
            if (matName.includes("tire") || matName.includes("tyre") || matName.includes("hose") || meshName.includes("tyre")) {
              m.color.setHex(0x191a1f);
              m.metalness = 0.03;
              m.roughness = 0.78;
              m.envMapIntensity = 0.34;
            } else if (matName.startsWith("body")) {
              m.color.setHex(0x181a1f);
              m.metalness = 0.22;
              m.roughness = 0.34;
              m.envMapIntensity = 0.74;
            } else if (
              matName.includes("08___") ||
              (matName.includes("default") && m.color.r < 0.08 && m.color.g < 0.08)
            ) {
              m.color.setHex(0x202228);
              m.metalness = 0.08;
              m.roughness = 0.56;
              m.envMapIntensity = 0.52;
            } else if (matName.includes("metal")) {
              m.color.setHex(0x9aa0ac);
              m.metalness = 0.88;
              m.roughness = 0.22;
              m.envMapIntensity = 1.05;
            } else if (matName.includes("engine")) {
              m.color.setHex(0xa1a7b3);
              m.metalness = 0.78;
              m.roughness = 0.30;
              m.envMapIntensity = 0.95;
            } else if (
              matName.includes("05___") ||
              matName.includes("material.042") ||
              matName.includes("material.043") ||
              matName.includes("material.044") ||
              matName.includes("material.045") ||
              (m.color.g > 0.25 && m.color.g > m.color.r * 2.5)
            ) {
              // Neutralize green seat bolsters, wheel hub accents, and engine trim into matte charcoal matching the seat
              m.color.setHex(0x1d1f25);
              m.metalness = 0.08;
              m.roughness = 0.58;
              m.envMapIntensity = 0.48;
            } else if (matName.startsWith("material.")) {
              m.metalness = 0.08;
              m.roughness = 0.42;
              m.envMapIntensity = 0.45;
            } else {
              m.metalness = Math.min(0.85, (m.metalness ?? 0) + 0.3);
              m.roughness = Math.max(0.22, (m.roughness ?? 1) - 0.3);
              m.envMapIntensity = 0.65;
            }
            m.needsUpdate = true;
          };
          if (Array.isArray(mat)) mat.forEach(apply); else apply(mat);
        });

        // Wrap normalized so local front (+Z or -X) cleanly faces the camera at theta = 0
        const box    = new THREE.Box3().setFromObject(obj);
        const size   = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale  = 2.55 / maxDim;
        obj.position.sub(center);
        const wrap = new THREE.Group();
        wrap.add(obj);
        wrap.scale.setScalar(scale);
        wrap.position.y = Math.max(-0.54 + 0.5 * size.y * scale, -0.1 * size.y * scale);
        wrap.rotation.y = -Math.PI * 0.25;
        scene.add(wrap);
        modelWrapRef.current = wrap;
      },
    );

    /* Helix — two CSS3DObjects per bead (back + front copy) */
    const initY: Float32Array = new Float32Array(HELIX_TOTAL);
    const backBeads:  CSS3DObject[] = [];
    const frontBeads: CSS3DObject[] = [];

    for (let i = 0; i < HELIX_TOTAL; i++) {
      initY[i] = HELIX_PITCH * (i / HELIX_BPR) - HELIX_H / 2;
      const angle = 2 * Math.PI * (i / HELIX_BPR);
      const card = cards[i % cards.length];

      // Back-scene element
      const elB = document.createElement("div");
      elB.innerHTML = cardMarkup(card);
      const objB = new CSS3DObject(elB);
      objB.position.set(HELIX_R * Math.cos(angle), initY[i] + HELIX_Y_OFFSET, HELIX_R * Math.sin(angle));
      objB.scale.setScalar(CARD_SCALE_3D);
      sceneBack.add(objB);
      backBeads.push(objB);

      // Front-scene element (separate DOM node)
      const elF = document.createElement("div");
      elF.innerHTML = cardMarkup(card);
      const objF = new CSS3DObject(elF);
      objF.position.set(HELIX_R * Math.cos(angle), initY[i] + HELIX_Y_OFFSET, HELIX_R * Math.sin(angle));
      objF.scale.setScalar(CARD_SCALE_3D);
      sceneFront.add(objF);
      frontBeads.push(objF);
    }

    const onResize = () => {
      const wR = host.clientWidth, hR = host.clientHeight;
      if (!wR || !hR) return;
      camera.aspect = wR / hR; camera.updateProjectionMatrix();
      renderer.setSize(wR, hR);
      rBack.setSize(wR, hR);
      rFront.setSize(wR, hR);
    };
    window.addEventListener("resize", onResize);

    /* Reused vector for NDC projection inside the render loop */
    const _proj = new THREE.Vector3();

    /* Loop — helix-v3 coupling + two-layer visibility toggle */
    let theta = 0;
    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      theta += (rotationRef.current - theta) * 0.1;

      // Motion blur: proportional to remaining lag (pending rotation).
      // Large lag = fast scroll = more blur. Settles smoothly to zero.
      const lag = Math.abs(rotationRef.current - theta);
      const blurPx = Math.min(lag * 6, 5);
      const blurVal = blurPx > 0.4 ? `blur(${blurPx.toFixed(1)}px)` : "";
      (cssBack  as HTMLElement).style.filter = blurVal;
      (cssFront as HTMLElement).style.filter = blurVal;

      const totalLift = theta * (HELIX_PITCH / (2 * Math.PI)) * COUPLING;

      for (let i = 0; i < HELIX_TOTAL; i++) {
        let wy = initY[i] + totalLift;
        while (wy >  HELIX_H / 2) { initY[i] -= HELIX_H; wy -= HELIX_H; }
        while (wy < -HELIX_H / 2) { initY[i] += HELIX_H; wy += HELIX_H; }
        const angle = 2 * Math.PI * (i / HELIX_BPR) + theta;
        const x = HELIX_R * Math.cos(angle);
        const z = HELIX_R * Math.sin(angle);
        const y = wy + HELIX_Y_OFFSET;

        backBeads[i].position.set(x, y, z);
        frontBeads[i].position.set(x, y, z);

        // Carousel rotation — card faces outward from ring center (not billboard).
        // rot = PI/2 - angle makes the card's CSS face point radially outward.
        const rot = Math.PI / 2 - angle;
        backBeads[i].rotation.y  = rot;
        frontBeads[i].rotation.y = rot;

        const backEl  = backBeads[i].element  as HTMLElement;
        const frontEl = frontBeads[i].element as HTMLElement;
        const outOfBand = Math.abs(wy) > VISIBLE_HALF;
        const nz = z / HELIX_R;  // sin(angle): +1 = front, -1 = back

        // NDC-y cull: project to screen and hide any back card whose center
        // lands above NDC y=0 (top half of screen), where the WebGL canvas
        // is transparent and the car silhouette cannot occlude it.
        _proj.set(x, y, z).project(camera);
        // Tighter cull: hide back cards projecting anywhere in the upper half of
        // viewport (above the car's silhouette) to kill ghost cards above the wheel.
        const aboveCarTop = _proj.y > -0.15;

        if (outOfBand) {
          backEl.style.visibility  = "hidden";
          frontEl.style.visibility = "hidden";
        } else if (nz >= 0) {
          backEl.style.visibility  = "hidden";
          frontEl.style.visibility = "visible";
        } else if (!aboveCarTop) {
          // Back card projecting at/below car body — car pixels occlude naturally
          backEl.style.visibility  = "visible";
          frontEl.style.visibility = "hidden";
        } else {
          // Back card projecting above car top — canvas transparent there, hide it
          backEl.style.visibility  = "hidden";
          frontEl.style.visibility = "hidden";
        }
      }

      if (modelWrapRef.current) {
        // Base pose: front-left 3/4 view. Scroll-driven rotation added on top.
        modelWrapRef.current.rotation.y = -Math.PI * 0.25 + theta;
      }

      renderer.render(scene, camera);
      rBack.render(sceneBack, camera);
      rFront.render(sceneFront, camera);
    };
    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      pmrem.dispose();
      renderer.dispose();
      host.innerHTML = "";
      cssBack.innerHTML = "";
      cssFront.innerHTML = "";
    };
  }, [modelUrl, cards]);

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden vd-spiral-stage"
      style={{ height: "100vh", background: "transparent" }}
    >
      <div className="relative w-full h-full overflow-hidden">

        {/* ── Decorative ambient layer (z:0, below everything) ── */}
        {/* Orange radial glow — pulses gently behind the car */}
        <div aria-hidden className="vd-hero-glow" />
        {/* Breathing depth ring */}
        <div aria-hidden className="vd-hero-ring" />

        {/* ── Wordmark — above CSS3D layers (z:25) ── */}
        <div
          className="absolute left-0 right-0 flex justify-center pointer-events-none"
          style={{ top: "9%", zIndex: 25 }}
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

        {/* ── Scaled 3D scene ── */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: "translateY(-4%) scale(0.9)",
            transformOrigin: "center center",
            zIndex: 1,
          }}
        >
          {/* Floor CSS gradient (never clips cards — below WebGL) */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: "50%", bottom: "6%",
              transform: "translateX(-50%)",
              width: "82%", height: "28%",
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(242,240,234,0.92) 0%, " +
                "rgba(242,240,234,0.5) 45%, rgba(242,240,234,0) 75%)",
              zIndex: 0,
              pointerEvents: "none",
              filter: "blur(3px)",
            }}
          />

          {/* BACK CSS3D — below canvas; vignette mask fades all 4 edges */}
          <div
            ref={cssBackRef}
            className="absolute inset-0 w-full h-full vd-card-vignette"
            aria-hidden
            style={{ zIndex: 1, pointerEvents: "none" }}
          />

          {/* WebGL canvas — car + shadow */}
          <div
            ref={canvasHostRef}
            className="absolute inset-0 w-full h-full"
            aria-label="Interactive 3D vehicle model"
            style={{ zIndex: 10 }}
          />

          {/* FRONT CSS3D — above canvas; vignette mask fades all 4 edges */}
          <div
            ref={cssFrontRef}
            className="absolute inset-0 w-full h-full vd-card-vignette"
            aria-hidden
            style={{ zIndex: 20, pointerEvents: "none" }}
          />
        </div>

        {/* ── Scroll hint at bottom ── */}
        <div
          aria-hidden
          className="absolute left-0 right-0 flex justify-center pointer-events-none"
          style={{ bottom: "5%", zIndex: 26 }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              opacity: 0.5,
              animation: "vd-float 2.4s ease-in-out infinite",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-mono, monospace)",
                fontSize: "0.56rem",
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "var(--ink-muted)",
              }}
            >
              scroll to explore
            </span>
            <svg width="12" height="18" viewBox="0 0 12 18" fill="none">
              <rect x="1" y="1" width="10" height="16" rx="5" stroke="currentColor" strokeWidth="1.2"/>
              <circle cx="6" cy="5" r="1.5" fill="currentColor">
                <animate attributeName="cy" values="5;11;5" dur="1.8s" repeatCount="indefinite"/>
              </circle>
            </svg>
          </div>
        </div>

      </div>
    </section>
  );
}

/* Card markup — uses vd-lg-card glass morphism from globals.css.
   Width/height overridden inline so CSS class dimensions don't apply. */
function cardMarkup(card: SpiralCardDef): string {
  const label   = escapeHtml(card.label);
  const tagline = card.tagline ? escapeHtml(card.tagline).replace(/\n/g, "<br/>") : "";
  const imgSrc  = card.image ? escapeHtml(card.image) : "";

  if (imgSrc) {
    return `
      <div class="vd-lg-card vd-lg-card-image"
           style="width:180px;min-height:210px;backface-visibility:hidden;-webkit-backface-visibility:hidden;">
        <div class="vd-lg-card-pill">${label}</div>
        <div class="vd-lg-card-photo" style="background-image:url('${imgSrc}')"></div>
      </div>`;
  }
  return `
    <div class="vd-lg-card"
         style="width:180px;min-height:210px;backface-visibility:hidden;-webkit-backface-visibility:hidden;">
      <div class="vd-lg-card-pill">${label}</div>
      <div class="vd-lg-card-tagline" style="margin-top:auto;">${tagline}</div>
    </div>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
