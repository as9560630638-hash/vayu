"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Circle,
  CircleDot,
  Clock,
  Cog,
  Flame,
  Gauge,
  Hexagon,
  Layers,
  Plus,
  Trophy,
  UserPlus,
  Wind,
} from "lucide-react";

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
  Cog,
  Wind,
  Flame,
  Trophy,
  Layers,
  UserPlus,
  Circle,
  Clock,
} as const;

type Props = {
  modelUrl: string;
  cards: SpiralCardDef[];
  wordmarkTop: string;
  wordmarkPixel: string;
};

/* Scroll & orbit tuning */
const TOTAL_ROTATIONS   = 1.0;
const WHEEL_SENSITIVITY = 620;

function SpiralCardNode({
  card,
  refCb,
}: {
  card: SpiralCardDef;
  refCb: (el: HTMLElement | null) => void;
}) {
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
      {card.tagline && <div className="vd-lg-card-tagline">{card.tagline}</div>}
    </div>
  );

  const baseStyle: React.CSSProperties = {
    position: "absolute",
    top: 0,
    left: 0,
    willChange: "transform, opacity",
    visibility: "hidden",
    transformOrigin: "center center",
  };

  if (interactive && card.href) {
    return (
      <Link href={card.href} aria-label={card.label} ref={refCb} style={baseStyle}>
        {inner}
      </Link>
    );
  }
  return (
    <div aria-hidden ref={refCb} style={baseStyle}>
      {inner}
    </div>
  );
}

/**
 * Interactive Hero Stage combining a Three.js go-kart + rotating circular turntable plinth
 * with the staging front-facing frosted 2.5D elliptical card carousel (depth-scaled, dimmed
 * behind the WebGL car, clickable in front). Wheel/drag rotation activates only when the
 * pointer is directly over the kart or visible cards so normal page scrolling never stalls.
 */
export default function ScrollSpiralHero({
  modelUrl,
  cards,
  wordmarkTop,
  wordmarkPixel,
}: Props) {
  const containerRef  = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const cardLayerRef  = useRef<HTMLDivElement | null>(null);
  const cardRefs      = useRef<(HTMLElement | null)[]>([]);
  const modelWrapRef  = useRef<THREE.Object3D | null>(null);
  const cameraRef     = useRef<THREE.PerspectiveCamera | null>(null);
  const stageSizeRef  = useRef({ w: 0, h: 0 });
  const progressRef   = useRef(0);
  const rotationRef   = useRef(0);

  /* Selective wheel & drag over kart / visible cards (never hijacks full-page scroll) */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const isOverTarget = (clientX: number, clientY: number): boolean => {
      const cRect = container.getBoundingClientRect();
      if (
        clientX < cRect.left ||
        clientX > cRect.right ||
        clientY < cRect.top ||
        clientY > cRect.bottom
      ) {
        return false;
      }

      // 1. Check currently visible cards (with 8px forgiving edge padding)
      for (const el of cardRefs.current) {
        if (!el || el.style.visibility !== "visible") continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 12 || r.height <= 12) continue;
        if (
          clientX >= r.left - 8 &&
          clientX <= r.right + 8 &&
          clientY >= r.top - 8 &&
          clientY <= r.bottom + 8
        ) {
          return true;
        }
      }

      // 2. 5-point cross raycast against the loaded 3D go-kart mesh
      const cam = cameraRef.current;
      const model = modelWrapRef.current;
      const host = canvasHostRef.current;
      if (cam && model && host) {
        const rect = host.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const offsets: [number, number][] = [
            [0, 0],
            [-22, 0],
            [22, 0],
            [0, -22],
            [0, 22],
          ];
          for (const [ox, oy] of offsets) {
            const px = clientX + ox;
            const py = clientY + oy;
            if (px < rect.left || px > rect.right || py < rect.top || py > rect.bottom) continue;
            ndc.x = ((px - rect.left) / rect.width) * 2 - 1;
            ndc.y = -((py - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(ndc, cam);
            if (raycaster.intersectObject(model, true).length > 0) {
              return true;
            }
          }
        }
      }
      return false;
    };

    const onWheel = (e: WheelEvent) => {
      if (!isOverTarget(e.clientX, e.clientY)) return;
      const delta = e.deltaY;
      const next = progressRef.current + delta / WHEEL_SENSITIVITY;
      if (delta > 0 && progressRef.current >= 1) return;
      if (delta < 0 && progressRef.current <= 0) return;
      e.preventDefault();
      progressRef.current = Math.max(0, Math.min(1, next));
      rotationRef.current = progressRef.current * Math.PI * 2 * TOTAL_ROTATIONS;
    };

    let dragging = false;
    let lastX = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (!isOverTarget(e.clientX, e.clientY)) return;
      dragging = true;
      lastX = e.clientX;
      container.style.cursor = "grabbing";
    };
    const onPointerMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        const next = progressRef.current - dx / 420;
        progressRef.current = Math.max(0, Math.min(1, next));
        rotationRef.current = progressRef.current * Math.PI * 2 * TOTAL_ROTATIONS;
        return;
      }
      container.style.cursor = isOverTarget(e.clientX, e.clientY) ? "grab" : "";
    };
    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      container.style.cursor = "";
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  /* WebGL 3D scene + staging elliptical 2.5D card projection loop */
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    let cancelled = false;
    let animId = 0;

    const w = host.clientWidth || 800;
    const h = host.clientHeight || 600;
    stageSizeRef.current = { w, h };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 100);
    camera.position.set(0, 0.55, 4.5);
    camera.lookAt(0, -0.15, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    /* Balanced charcoal automotive studio env + key/fill/rim lighting */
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

    /* ── Circular Showroom Turntable Plinth ── */
    const plinthCanvas = document.createElement("canvas");
    plinthCanvas.width = plinthCanvas.height = 1024;
    const pctx = plinthCanvas.getContext("2d")!;
    const cxP = 512;
    const cyP = 512;

    const pGrad = pctx.createRadialGradient(cxP, cyP, 40, cxP, cyP, 512);
    pGrad.addColorStop(0.0, "#dcd8ce");
    pGrad.addColorStop(0.62, "#e5e2d8");
    pGrad.addColorStop(0.92, "#dad6cc");
    pGrad.addColorStop(1.0, "#c8c3b8");
    pctx.fillStyle = pGrad;
    pctx.fillRect(0, 0, 1024, 1024);

    const drawRing = (r: number, color: string, lineW: number) => {
      pctx.beginPath();
      pctx.arc(cxP, cyP, r, 0, Math.PI * 2);
      pctx.strokeStyle = color;
      pctx.lineWidth = lineW;
      pctx.stroke();
    };
    drawRing(474, "rgba(18, 18, 22, 0.22)", 2);
    drawRing(442, "rgba(18, 18, 22, 0.12)", 1.5);
    drawRing(320, "rgba(18, 18, 22, 0.08)", 1.5);

    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isCardinal = deg % 90 === 0;
      const isMajor = deg % 30 === 0;
      const rOuter = 472;
      const rInner = isCardinal ? 436 : isMajor ? 448 : 460;
      pctx.beginPath();
      pctx.moveTo(cxP + Math.cos(rad) * rInner, cyP + Math.sin(rad) * rInner);
      pctx.lineTo(cxP + Math.cos(rad) * rOuter, cyP + Math.sin(rad) * rOuter);
      pctx.strokeStyle = isCardinal
        ? "rgba(255, 79, 0, 0.85)"
        : isMajor
        ? "rgba(20, 20, 24, 0.34)"
        : "rgba(20, 20, 24, 0.15)";
      pctx.lineWidth = isCardinal ? 4 : isMajor ? 2.2 : 1.2;
      pctx.stroke();
    }

    pctx.save();
    pctx.fillStyle = "rgba(20, 20, 24, 0.32)";
    pctx.font = "600 18px monospace";
    pctx.textAlign = "center";
    pctx.textBaseline = "middle";
    pctx.fillText("RUDRA #02 // PADDOCK TURNTABLE", cxP, cyP + 408);
    pctx.restore();

    const plinthTex = new THREE.CanvasTexture(plinthCanvas);
    plinthTex.colorSpace = THREE.SRGBColorSpace;
    plinthTex.anisotropy = 8;

    const turntableGroup = new THREE.Group();

    const plinthDeckGeo = new THREE.CylinderGeometry(1.27, 1.29, 0.034, 96);
    const plinthDeckSideMat = new THREE.MeshStandardMaterial({
      color: 0x353841,
      metalness: 0.78,
      roughness: 0.28,
    });
    const plinthDeckTopMat = new THREE.MeshStandardMaterial({
      map: plinthTex,
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.42,
    });
    const plinthDeck = new THREE.Mesh(plinthDeckGeo, [
      plinthDeckSideMat,
      plinthDeckTopMat,
      plinthDeckSideMat,
    ]);
    plinthDeck.position.y = -0.562;
    turntableGroup.add(plinthDeck);

    const collarGeo = new THREE.CylinderGeometry(1.295, 1.33, 0.026, 96);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x1c1e24,
      metalness: 0.86,
      roughness: 0.26,
      envMapIntensity: 0.9,
    });
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.position.y = -0.588;
    turntableGroup.add(collarMesh);

    const trimGeo = new THREE.TorusGeometry(1.288, 0.0042, 12, 128);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xff4f00,
      emissive: 0xff4f00,
      emissiveIntensity: 0.35,
      metalness: 0.35,
      roughness: 0.32,
    });
    const trimRing = new THREE.Mesh(trimGeo, trimMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = -0.573;
    turntableGroup.add(trimRing);

    scene.add(turntableGroup);

    const baseHaloCanvas = document.createElement("canvas");
    baseHaloCanvas.width = baseHaloCanvas.height = 512;
    const hctx = baseHaloCanvas.getContext("2d")!;
    const hgrad = hctx.createRadialGradient(256, 256, 120, 256, 256, 254);
    hgrad.addColorStop(0.0, "rgba(10,10,10,0.22)");
    hgrad.addColorStop(0.65, "rgba(10,10,10,0.09)");
    hgrad.addColorStop(1.0, "rgba(10,10,10,0)");
    hctx.fillStyle = hgrad;
    hctx.fillRect(0, 0, 512, 512);
    const baseHaloTex = new THREE.CanvasTexture(baseHaloCanvas);
    const baseHaloMat = new THREE.MeshBasicMaterial({ map: baseHaloTex, transparent: true, depthWrite: false });
    const baseHalo = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 3.05), baseHaloMat);
    baseHalo.rotation.x = -Math.PI / 2;
    baseHalo.position.y = -0.602;
    scene.add(baseHalo);

    const blobCanvas = document.createElement("canvas");
    blobCanvas.width = blobCanvas.height = 512;
    const bctx = blobCanvas.getContext("2d")!;
    const grad = bctx.createRadialGradient(256, 256, 10, 256, 256, 240);
    grad.addColorStop(0, "rgba(10,10,10,0.48)");
    grad.addColorStop(0.38, "rgba(10,10,10,0.26)");
    grad.addColorStop(0.72, "rgba(10,10,10,0.08)");
    grad.addColorStop(1, "rgba(10,10,10,0)");
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 512, 512);
    const blobTex = new THREE.CanvasTexture(blobCanvas);
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.55), blobMat);
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.543;
    turntableGroup.add(blob);

    /* GLB Go-Kart load & clean dark/chrome PBR material override */
    const loader = new GLTFLoader();
    loader.load(modelUrl, (gltf) => {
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
            m.roughness = 0.3;
            m.envMapIntensity = 0.95;
          } else if (
            matName.includes("05___") ||
            matName.includes("material.042") ||
            matName.includes("material.043") ||
            matName.includes("material.044") ||
            matName.includes("material.045") ||
            (m.color.g > 0.25 && m.color.g > m.color.r * 2.5)
          ) {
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
        if (Array.isArray(mat)) mat.forEach(apply);
        else apply(mat);
      });

      const box = new THREE.Box3().setFromObject(obj);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.55 / maxDim;
      obj.position.sub(center);
      const wrap = new THREE.Group();
      wrap.add(obj);
      wrap.scale.setScalar(scale);
      wrap.position.y = Math.max(-0.54 + 0.5 * size.y * scale, -0.1 * size.y * scale);
      wrap.rotation.y = -Math.PI * 0.25;
      scene.add(wrap);
      modelWrapRef.current = wrap;
    });

    const onResize = () => {
      const wR = host.clientWidth;
      const hR = host.clientHeight;
      if (!wR || !hR) return;
      camera.aspect = wR / hR;
      camera.updateProjectionMatrix();
      renderer.setSize(wR, hR);
      stageSizeRef.current = { w: wR, h: hR };
    };
    window.addEventListener("resize", onResize);

    const cardCount = Math.max(1, cards.length);
    let theta = 0;
    const t0 = performance.now();

    const tick = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(tick);

      theta += (rotationRef.current - theta) * 0.12;

      const elapsed = (performance.now() - t0) * 0.001;
      const idleFade = Math.max(0, 1 - progressRef.current * 8);
      const idleNudge = Math.sin(elapsed * 0.9) * 0.08 * idleFade;

      if (modelWrapRef.current) {
        const yaw = -Math.PI * 0.25 + idleNudge + theta;
        modelWrapRef.current.rotation.y = yaw;
        turntableGroup.rotation.y = yaw;
      }

      renderer.render(scene, camera);

      // Staging front-facing 2.5D elliptical ring projection (no motion blur)
      const { w: sw, h: sh } = stageSizeRef.current;
      if (sw > 0 && sh > 0) {
        const cx = sw / 2;
        const cy = 0.62 * sh;
        const sScale = Math.min(1, Math.max(0.55, sw / 1280));
        const rx = 500 * sScale;
        const ry = 190 * sScale;
        const rotOffset = -Math.PI / 2;
        const fadeStartY = 0.3 * sh;
        const fadeEndY = 0.18 * sh;

        for (let i = 0; i < cardCount; i++) {
          const el = cardRefs.current[i];
          if (!el) continue;

          const angle = (i / cardCount) * Math.PI * 2 + theta + rotOffset;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const px = cx + rx * cosA;
          const py = cy + ry * sinA * 0.38;
          const cardScale = 0.66 + 0.34 * ((sinA + 1) / 2);
          const isFront = sinA > 0;
          const baseOpacity = isFront ? 1 : 0.32;
          const zIdx = isFront ? 20 : 5;

          let yFade = 1;
          if (py < fadeStartY) {
            yFade = Math.max(0, (py - fadeEndY) / (fadeStartY - fadeEndY));
          }

          el.style.visibility = yFade > 0.02 ? "visible" : "hidden";
          el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%) scale(${cardScale})`;
          el.style.opacity = String(baseOpacity * yFade);
          el.style.filter = "none";
          el.style.zIndex = String(zIdx);
          el.style.pointerEvents = isFront && cardScale > 0.75 && yFade > 0.7 ? "auto" : "none";
        }
      }
    };
    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      cameraRef.current = null;
      plinthDeckGeo.dispose();
      plinthDeckSideMat.dispose();
      plinthDeckTopMat.dispose();
      plinthTex.dispose();
      collarGeo.dispose();
      collarMat.dispose();
      trimGeo.dispose();
      trimMat.dispose();
      baseHalo.geometry.dispose();
      baseHaloMat.dispose();
      baseHaloTex.dispose();
      blob.geometry.dispose();
      blobMat.dispose();
      blobTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      host.innerHTML = "";
    };
  }, [modelUrl, cards.length]);

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden vd-spiral-stage"
      style={{ height: "calc(100vh - 69px)", minHeight: 560, background: "transparent" }}
    >
      <div className="relative w-full h-full overflow-hidden">
        {/* Decorative warm orange glow & subtle breath ring */}
        <div aria-hidden className="vd-hero-glow" />
        <div aria-hidden className="vd-hero-ring" />

        {/* Wordmark */}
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

        {/* Scaled 3D car stage + frosted React card ring */}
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
            ref={cardLayerRef}
            className="pointer-events-none"
            style={{ position: "absolute", inset: 0 }}
          >
            {cards.map((card, idx) => (
              <SpiralCardNode
                key={`${card.label}-${idx}`}
                card={card}
                refCb={(el) => {
                  cardRefs.current[idx] = el;
                }}
              />
            ))}
          </div>
        </div>

        {/* Subtle micro-hint at bottom */}
        <div
          aria-hidden
          className="absolute left-0 right-0 flex justify-center pointer-events-none"
          style={{ bottom: "3.2%", zIndex: 26 }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "0.52rem",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "var(--ink-muted)",
              opacity: 0.45,
            }}
          >
            scroll over it to rotate
          </span>
        </div>
      </div>
    </section>
  );
}
