"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

type ContourPoint = { x: number; y: number };

/**
 * Extracts closed, non-crossing outer contours from a solid pixel grid using
 * directed lattice edge walking (pixel corners) so thin feather silhouettes
 * extrude cleanly without self-intersection spikes.
 */
function extractOuterContours(solid: Uint8Array, pw: number, ph: number): ContourPoint[][] {
  const edges = new Map<string, ContourPoint[]>();
  const key = (x: number, y: number) => `${x},${y}`;
  const addEdge = (x1: number, y1: number, x2: number, y2: number) => {
    const k = key(x1, y1);
    const list = edges.get(k);
    if (list) list.push({ x: x2, y: y2 });
    else edges.set(k, [{ x: x2, y: y2 }]);
  };

  const at = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < pw && y < ph && solid[y * pw + x] === 1;

  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      if (!at(x, y)) continue;
      if (!at(x, y - 1)) addEdge(x, y, x + 1, y);
      if (!at(x + 1, y)) addEdge(x + 1, y, x + 1, y + 1);
      if (!at(x, y + 1)) addEdge(x + 1, y + 1, x, y + 1);
      if (!at(x - 1, y)) addEdge(x, y + 1, x, y);
    }
  }

  const loops: ContourPoint[][] = [];
  const dirAngle = (dx: number, dy: number) => Math.atan2(dy, dx);

  for (const [startKey, nexts] of edges.entries()) {
    while (nexts.length > 0) {
      const [sx, sy] = startKey.split(",").map(Number);
      const first = nexts.pop()!;
      const loop: ContourPoint[] = [{ x: sx, y: sy }];
      let px = sx;
      let py = sy;
      let cx = first.x;
      let cy = first.y;
      let guard = pw * ph * 4;

      while (!(cx === sx && cy === sy) && guard-- > 0) {
        loop.push({ x: cx, y: cy });
        const ck = key(cx, cy);
        const candidates = edges.get(ck);
        if (!candidates || candidates.length === 0) break;

        let chosenIdx = 0;
        if (candidates.length > 1) {
          // Prefer rightmost turn around exterior contour
          const inAngle = dirAngle(cx - px, cy - py);
          let bestTurn = Infinity;
          for (let i = 0; i < candidates.length; i++) {
            const outAngle = dirAngle(candidates[i].x - cx, candidates[i].y - cy);
            let turn = outAngle - inAngle;
            while (turn <= -Math.PI) turn += Math.PI * 2;
            while (turn > Math.PI) turn -= Math.PI * 2;
            if (turn < bestTurn) {
              bestTurn = turn;
              chosenIdx = i;
            }
          }
        }
        const chosen = candidates.splice(chosenIdx, 1)[0];
        px = cx;
        py = cy;
        cx = chosen.x;
        cy = chosen.y;
      }

      if (loop.length >= 12) {
        loops.push(loop);
      }
    }
  }

  return loops;
}

function simplifyCollinearAndSmooth(pts: ContourPoint[], passes = 2): ContourPoint[] {
  // Remove intermediate collinear points along straight axis runs first
  const clean: ContourPoint[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const cross = (curr.x - prev.x) * (next.y - curr.y) - (curr.y - prev.y) * (next.x - curr.x);
    if (Math.abs(cross) > 1e-4) clean.push(curr);
  }

  let cur = clean.length >= 8 ? clean : pts;
  for (let p = 0; p < passes; p++) {
    const next: ContourPoint[] = [];
    for (let i = 0; i < cur.length; i++) {
      const a = cur[i];
      const b = cur[(i + 1) % cur.length];
      next.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y });
      next.push({ x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y });
    }
    cur = next;
  }
  return cur;
}

function polygonSignedArea(pts: ContourPoint[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

/**
 * Builds derived metallic albedo, roughness, metalness, and embossed Sobel
 * normal textures directly from `/newlogo.png` so feather strokes and lettering
 * read cleanly as milled chrome over satin obsidian titanium.
 */
function buildCrestPbrTextures(img: HTMLImageElement) {
  const tw = 768;
  const th = Math.round(tw * (img.height / img.width));

  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = tw;
  srcCanvas.height = th;
  const srcCtx = srcCanvas.getContext("2d")!;
  srcCtx.drawImage(img, 0, 0, tw, th);
  const srcData = srcCtx.getImageData(0, 0, tw, th).data;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = tw;
  colorCanvas.height = th;
  const colorCtx = colorCanvas.getContext("2d")!;
  const colorImg = colorCtx.createImageData(tw, th);

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = tw;
  roughCanvas.height = th;
  const roughCtx = roughCanvas.getContext("2d")!;
  const roughImg = roughCtx.createImageData(tw, th);

  const metalCanvas = document.createElement("canvas");
  metalCanvas.width = tw;
  metalCanvas.height = th;
  const metalCtx = metalCanvas.getContext("2d")!;
  const metalImg = metalCtx.createImageData(tw, th);

  const heightField = new Float32Array(tw * th);

  for (let i = 0; i < tw * th; i++) {
    const p = i * 4;
    const r = srcData[p];
    const g = srcData[p + 1];
    const b = srcData[p + 2];
    const a = srcData[p + 3];

    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const isSolid = a > 120;
    // Remap black ink -> rich brushed titanium charcoal (#22242a) and white details -> chrome (#f6f7f9)
    const bright = isSolid ? lum : 0.88;
    const shade = Math.round(34 + bright * (248 - 34));

    // Subtle linear brushed grain horizontally for authentic CNC metal realism
    const gx = i % tw;
    const gy = (i / tw) | 0;
    const brush = ((Math.sin(gy * 0.65) + Math.cos(gx * 0.09)) * 0.5) * 4;
    const cVal = Math.max(0, Math.min(255, Math.round(shade + brush)));

    colorImg.data[p] = cVal;
    colorImg.data[p + 1] = cVal;
    colorImg.data[p + 2] = Math.min(255, cVal + 3);
    colorImg.data[p + 3] = 255;

    // Chrome trim is super glossy (~0.09 roughness); dark body is brushed satin (~0.28 roughness)
    const roughVal = Math.round((0.28 - bright * 0.19) * 255);
    roughImg.data[p] = roughVal;
    roughImg.data[p + 1] = roughVal;
    roughImg.data[p + 2] = roughVal;
    roughImg.data[p + 3] = 255;

    // Chrome rim = high metalness (~0.98); dark anodized base = ~0.78
    const metalVal = Math.round((0.78 + bright * 0.2) * 255);
    metalImg.data[p] = metalVal;
    metalImg.data[p + 1] = metalVal;
    metalImg.data[p + 2] = metalVal;
    metalImg.data[p + 3] = 255;

    heightField[i] = isSolid ? bright : 0.5;
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  metalCtx.putImageData(metalImg, 0, 0);

  // Compute crisp embossed tangent-space Sobel normal map
  const normCanvas = document.createElement("canvas");
  normCanvas.width = tw;
  normCanvas.height = th;
  const normCtx = normCanvas.getContext("2d")!;
  const normImg = normCtx.createImageData(tw, th);
  const strength = 1.55;

  const hAt = (x: number, y: number) =>
    heightField[Math.max(0, Math.min(th - 1, y)) * tw + Math.max(0, Math.min(tw - 1, x))];

  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const tl = hAt(x - 1, y - 1);
      const t = hAt(x, y - 1);
      const tr = hAt(x + 1, y - 1);
      const l = hAt(x - 1, y);
      const r = hAt(x + 1, y);
      const bl = hAt(x - 1, y + 1);
      const b = hAt(x, y + 1);
      const br = hAt(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;

      let nx = -dx;
      let ny = dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * tw + x) * 4;
      normImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normImg.data[idx + 3] = 255;
    }
  }
  normCtx.putImageData(normImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  const normalMap = new THREE.CanvasTexture(normCanvas);

  return { colorMap, roughnessMap, metalnessMap, normalMap };
}

/**
 * Interactive Three.js 3D extruded metallic Vayu Drifters eagle emblem built from
 * `/newlogo.png`, oscillating gently with sweeping specular highlights.
 */
export default function LogoCrest3D() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;

    const pointerTarget = { x: 0, y: 0 };
    const pointerCur = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTarget.x = Math.max(-1, Math.min(1, nx));
      pointerTarget.y = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);

    const img = new Image();
    img.src = "/newlogo.png";

    img.onload = () => {
      if (cancelled || !hostRef.current) return;

      const width = host.clientWidth || 420;
      const height = host.clientHeight || 320;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
      camera.position.set(0, 0.05, 5.4);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;

      host.innerHTML = "";
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      host.appendChild(renderer.domElement);

      // Studio HDR environment reflections
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();

      // Contour extraction on padded alpha mask
      const mw = 176;
      const mh = Math.max(40, Math.round(mw * (img.height / img.width)));
      const pad = 3;
      const pw = mw + pad * 2;
      const ph = mh + pad * 2;

      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = pw;
      maskCanvas.height = ph;
      const maskCtx = maskCanvas.getContext("2d")!;
      maskCtx.drawImage(img, pad, pad, mw, mh);
      const maskPx = maskCtx.getImageData(0, 0, pw, ph).data;

      const rawSolid = new Uint8Array(pw * ph);
      for (let i = 0; i < pw * ph; i++) {
        rawSolid[i] = maskPx[i * 4 + 3] > 132 ? 1 : 0;
      }

      // Close 1-px micro pinholes inside feathers so silhouette stays crisp
      const solid = new Uint8Array(rawSolid);
      for (let y = 1; y < ph - 1; y++) {
        for (let x = 1; x < pw - 1; x++) {
          const idx = y * pw + x;
          if (rawSolid[idx] === 1) continue;
          const n =
            rawSolid[(y - 1) * pw + x] +
            rawSolid[(y + 1) * pw + x] +
            rawSolid[y * pw + (x - 1)] +
            rawSolid[y * pw + (x + 1)];
          if (n >= 3) solid[idx] = 1;
        }
      }

      const rawLoops = extractOuterContours(solid, pw, ph);
      const badgeW = 3.25;
      const badgeH = badgeW * (img.height / img.width);

      // Select outer-area contours (filter tiny noise islands)
      const signedLoops = rawLoops
        .map((pts) => ({ pts: simplifyCollinearAndSmooth(pts, 2), area: polygonSignedArea(pts) }))
        .filter((l) => Math.abs(l.area) > 35)
        .sort((a, b) => Math.abs(b.area) - Math.abs(a.area));

      const outerLoop = signedLoops[0]?.pts;
      if (!outerLoop) return;

      const toWorld = (pt: ContourPoint) => {
        const u = (pt.x - pad) / mw;
        const vTop = (pt.y - pad) / mh;
        return new THREE.Vector2((u - 0.5) * badgeW, (0.5 - vTop) * badgeH);
      };

      const shape = new THREE.Shape();
      const firstPt = toWorld(outerLoop[0]);
      shape.moveTo(firstPt.x, firstPt.y);
      for (let i = 1; i < outerLoop.length; i++) {
        const p = toWorld(outerLoop[i]);
        shape.lineTo(p.x, p.y);
      }
      shape.closePath();

      const depth = 0.16;
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.012,
        bevelSegments: 2,
        curveSegments: 2,
      });
      extrudeGeo.translate(0, 0, -depth / 2);

      // Remap planar [0..1] UVs onto front and back caps
      const posAttr = extrudeGeo.getAttribute("position");
      const normAttr = extrudeGeo.getAttribute("normal");
      const uvAttr = extrudeGeo.getAttribute("uv");
      if (posAttr && normAttr && uvAttr) {
        for (let i = 0; i < posAttr.count; i++) {
          const px = posAttr.getX(i);
          const py = posAttr.getY(i);
          const nz = normAttr.getZ(i);
          let u = px / badgeW + 0.5;
          const v = py / badgeH + 0.5;
          if (nz < -0.5) u = 1 - u;
          uvAttr.setXY(i, Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
        }
        uvAttr.needsUpdate = true;
      }

      const { colorMap, roughnessMap, metalnessMap, normalMap } = buildCrestPbrTextures(img);

      const faceMat = new THREE.MeshPhysicalMaterial({
        map: colorMap,
        normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap,
        metalnessMap,
        roughness: 1.0,
        metalness: 1.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.09,
        envMapIntensity: 1.5,
      });

      const edgeChromeMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#d8dce3"),
        metalness: 0.98,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
        envMapIntensity: 1.75,
      });

      const crestMesh = new THREE.Mesh(extrudeGeo, [faceMat, edgeChromeMat]);
      const crestGroup = new THREE.Group();
      crestGroup.add(crestMesh);
      scene.add(crestGroup);

      // Studio lighting + sweeping specular glint light + subtle Vayu orange rim
      const amb = new THREE.AmbientLight("#fffaf2", 0.55);
      scene.add(amb);

      const topKey = new THREE.DirectionalLight("#ffffff", 1.55);
      topKey.position.set(2.5, 3.8, 4.5);
      scene.add(topKey);

      const glintLight = new THREE.PointLight("#ffffff", 9.5, 16, 1.6);
      glintLight.position.set(-2.5, 1.4, 3.4);
      scene.add(glintLight);

      const orangeRim = new THREE.PointLight("#ff4f00", 8.5, 10, 1.7);
      orangeRim.position.set(2.4, -0.6, -1.6);
      scene.add(orangeRim);

      const fillLeft = new THREE.DirectionalLight("#f4f6ff", 0.85);
      fillLeft.position.set(-3.5, 0.5, 2.5);
      scene.add(fillLeft);

      const ro = new ResizeObserver(() => {
        if (!host || !renderer) return;
        const w = host.clientWidth || 420;
        const h = host.clientHeight || 320;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(host);

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      const startTime = performance.now();
      const renderFrame = (now: number) => {
        if (cancelled || !renderer) return;
        const t = reducedMotion ? 0 : (now - startTime) * 0.001;

        pointerCur.x += (pointerTarget.x - pointerCur.x) * 0.08;
        pointerCur.y += (pointerTarget.y - pointerCur.y) * 0.08;

        // Gentle slight rotation (not full spin) + subtle metallic float
        crestGroup.rotation.y = Math.sin(t * 0.85) * 0.22 + pointerCur.x * 0.24;
        crestGroup.rotation.x = Math.sin(t * 0.55 + 0.5) * 0.055 - pointerCur.y * 0.12;
        crestGroup.rotation.z = Math.sin(t * 0.42) * 0.018;
        crestGroup.position.y = Math.sin(t * 1.1) * 0.03;

        // Sweeping specular gleam across feathers and bevels
        glintLight.position.x = Math.sin(t * 1.25) * 3.4;
        glintLight.position.y = 1.15 + Math.cos(t * 0.85) * 0.65;
        orangeRim.position.x = Math.cos(t * 0.7) * 2.6;

        renderer.render(scene, camera);
        raf = requestAnimationFrame(renderFrame);
      };

      setReady(true);
      raf = requestAnimationFrame(renderFrame);

      const prevCleanup = (host as HTMLDivElement & { __vdCleanup?: () => void }).__vdCleanup;
      prevCleanup?.();
      (host as HTMLDivElement & { __vdCleanup?: () => void }).__vdCleanup = () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
        extrudeGeo.dispose();
        colorMap.dispose();
        roughnessMap.dispose();
        metalnessMap.dispose();
        normalMap.dispose();
        faceMat.dispose();
        edgeChromeMat.dispose();
      };
    };

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      const cleanup = (host as HTMLDivElement & { __vdCleanup?: () => void }).__vdCleanup;
      cleanup?.();
      envRT?.dispose();
      pmrem?.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="relative w-full max-w-[440px] mx-auto select-none">
      {/* Soft warm studio glow halo behind the 3D eagle crest */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 rounded-full blur-2xl"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(255,79,0,0.09) 0%, rgba(255,255,255,0.6) 46%, transparent 74%)",
        }}
      />

      <div
        className="relative w-full h-[250px] sm:h-[290px] lg:h-[310px] cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Vayu Drifters metallic emblem"
      >
        <div ref={hostRef} className="w-full h-full" />
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/newlogo.png"
              alt="Vayu Drifters emblem"
              className="max-h-[210px] w-auto object-contain opacity-85"
              style={{ filter: "drop-shadow(0 16px 24px rgba(10,10,10,0.16))" }}
            />
          </div>
        )}
      </div>

      {/* Subtle grounded pedestal shadow ellipse */}
      <div
        aria-hidden
        className="mx-auto -mt-2 h-3 w-48 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(10,10,10,0.16) 0%, rgba(10,10,10,0.04) 55%, transparent 76%)",
        }}
      />
    </div>
  );
}
