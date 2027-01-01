"use client";

/**
 * RacingSceneSection
 *
 * Persistent R3F canvas as a fixed background behind a tall multi-section
 * container. Each content panel takes 60% of the viewport; the 3D scene is
 * framed in the remaining 40%, swapping sides on every section change.
 *
 * MVP scope: stylised cherry-blossom track (sunset env + fog + instanced sakura
 * trees + asphalt ground + the Go-Kart GLB). No real road mesh yet — kart
 * sits on an asphalt plane with blossom trees orbiting.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/* ──────────────────────────────────────────────────────────────────────────
 * 3D SCENE PRIMITIVES
 * ────────────────────────────────────────────────────────────────────────── */

/** Smoothly follow a target, called from inside <Canvas>. */
function CameraRig({ side }: { side: "left" | "right" }) {
  /* side = which 40% of the viewport the scene is framed in.
     "right" → car visually biased to viewport-right  → camera look-at shifts negative X
     "left"  → car visually biased to viewport-left   → camera look-at shifts positive X     */
  const target = useMemo(() => new THREE.Vector3(0, 0.5, 0), []);
  useFrame(({ camera }, dt) => {
    const wantX = side === "right" ? -1.6 : 1.6;
    const wantY = 1.6;
    const wantZ = 5.2;
    camera.position.x += (wantX - camera.position.x) * Math.min(1, dt * 3);
    camera.position.y += (wantY - camera.position.y) * Math.min(1, dt * 3);
    camera.position.z += (wantZ - camera.position.z) * Math.min(1, dt * 3);
    camera.lookAt(target);
  });
  return null;
}

function HeroKartModel({ url }: { url: string }) {
  const gltf = useLoader(GLTFLoader, url);
  const ref = useRef<THREE.Group>(null);

  /* Fit + boost-materials once. */
  const prepared = useMemo(() => {
    const scene = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2.6 / maxDim;
    scene.scale.setScalar(scale);
    scene.position.sub(center.multiplyScalar(scale));
    scene.position.y += 0.05;
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((raw) => {
        const m = raw as THREE.MeshStandardMaterial;
        if ("metalness" in m) m.metalness = Math.min(1, (m.metalness ?? 0.3) + 0.4);
        if ("roughness" in m) m.roughness = Math.max(0, (m.roughness ?? 0.6) - 0.35);
        m.needsUpdate = true;
      });
    });
    return scene;
  }, [gltf]);

  /* Slow idle rotation so the car never looks dead. */
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.12;
  });

  return (
    <group ref={ref}>
      <primitive object={prepared} />
    </group>
  );
}

/** Procedural sakura tree: dark trunk + layered pink-foam canopy. */
function SakuraTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 1.8, 6]} />
        <meshStandardMaterial color="#3a2a22" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.1, 0]} castShadow>
        <icosahedronGeometry args={[1.15, 0]} />
        <meshStandardMaterial color="#ffb7cb" roughness={0.9} />
      </mesh>
      <mesh position={[0.4, 1.9, 0.2]} castShadow>
        <icosahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#ffc9d9" roughness={0.9} />
      </mesh>
      <mesh position={[-0.35, 2.0, -0.3]} castShadow>
        <icosahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial color="#ffd0dd" roughness={0.9} />
      </mesh>
    </group>
  );
}

function SakuraForest() {
  /* Ring of trees around the car, deterministic seeded random so SSR stays
     stable and hot-reload doesn't shuffle the forest every save. */
  const trees = useMemo(() => {
    const out: { pos: [number, number, number]; scale: number }[] = [];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let i = 0; i < 40; i++) {
      const r = 7 + rand() * 9;
      const a = rand() * Math.PI * 2;
      const scale = 0.75 + rand() * 0.6;
      out.push({ pos: [Math.cos(a) * r, 0, Math.sin(a) * r], scale });
    }
    return out;
  }, []);

  return (
    <group>
      {trees.map((t, i) => (
        <SakuraTree key={i} position={t.pos} scale={t.scale} />
      ))}
    </group>
  );
}

/** Thin pink petal flecks drifting up from the ground — cheap GPU particles. */
function PetalMotes() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const COUNT = 80;

  const basis = useMemo(() => {
    const arr: { x: number; y0: number; z: number; speed: number; phase: number }[] = [];
    let seed = 4242;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let i = 0; i < COUNT; i++) {
      arr.push({
        x: (rand() - 0.5) * 14,
        y0: rand() * 3,
        z: (rand() - 0.5) * 14,
        speed: 0.15 + rand() * 0.25,
        phase: rand() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const dummy = new THREE.Object3D();
    for (let i = 0; i < COUNT; i++) {
      const b = basis[i];
      const y = ((b.y0 + t * b.speed) % 4) + 0.1;
      const sway = Math.sin(t * 0.6 + b.phase) * 0.3;
      dummy.position.set(b.x + sway, y, b.z);
      dummy.rotation.set(t + b.phase, t * 0.4, 0);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]}>
      <planeGeometry args={[0.08, 0.08]} />
      <meshBasicMaterial color="#ffc9d9" transparent opacity={0.85} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

function Scene({ modelUrl, side }: { modelUrl: string; side: "left" | "right" }) {
  return (
    <>
      {/* Sunset-tinted env light via drei preset. */}
      <Environment preset="sunset" />
      <ambientLight intensity={0.35} color={0xffd9b0} />
      <directionalLight
        position={[4, 6, 3]}
        intensity={1.8}
        color={0xffb98a}
        castShadow
      />
      <fog attach="fog" args={[0xf3c4b4, 10, 30]} />

      <CameraRig side={side} />

      {/* Asphalt ground. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]} receiveShadow>
        <circleGeometry args={[18, 48]} />
        <meshStandardMaterial color="#2a2522" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Painted road line radiating under the car for a hint of track. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.549, 0]}>
        <ringGeometry args={[2.4, 2.6, 48]} />
        <meshBasicMaterial color="#d9b48a" transparent opacity={0.6} />
      </mesh>

      <SakuraForest />
      <PetalMotes />

      <Suspense fallback={null}>
        <HeroKartModel url={modelUrl} />
      </Suspense>
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * SECTION SHELL — sticky canvas + scroll-choreographed panels
 * ────────────────────────────────────────────────────────────────────────── */

export interface RacingPanel {
  eyebrow: string;
  heading: string;
  body: string;
}

export interface RacingSceneSectionProps {
  modelUrl: string;
  panels: RacingPanel[];
}

export default function RacingSceneSection({ modelUrl, panels }: RacingSceneSectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [sectionVisible, setSectionVisible] = useState(false);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const sectionRef = useRef<HTMLElement | null>(null);

  /* Which side of the viewport the active panel occupies — odd = left. */
  const panelSide = (i: number): "left" | "right" => (i % 2 === 0 ? "left" : "right");
  /* And so the 3D camera frames the OPPOSITE side. */
  const sceneSide: "left" | "right" = panelSide(activeIdx) === "left" ? "right" : "left";

  /* Track which panel is centered in viewport. */
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        let best: IntersectionObserverEntry | null = null;
        for (const e of entries) {
          if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
        }
        if (best && best.isIntersecting) {
          const idx = Number((best.target as HTMLElement).dataset.panelIdx);
          if (!Number.isNaN(idx)) setActiveIdx(idx);
        }
      },
      { threshold: [0.25, 0.5, 0.75], rootMargin: "-20% 0px -20% 0px" },
    );
    panelRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [panels.length]);

  /* Show/hide the fixed canvas when the whole section enters/leaves viewport. */
  useEffect(() => {
    if (!sectionRef.current) return;
    const io = new IntersectionObserver(
      ([e]) => setSectionVisible(e.isIntersecting),
      { rootMargin: "0px" },
    );
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <>
      {/* Fixed 3D canvas — only painted while section is in viewport.
          `pointer-events: none` so scroll/wheel pass straight through. */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          opacity: sectionVisible ? 1 : 0,
          transition: "opacity 0.4s ease",
        }}
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.6, 5.5], fov: 42 }}
          gl={{ antialias: true, alpha: false }}
          style={{ width: "100%", height: "100%", background: "#f3c4b4" }}
        >
          <Suspense fallback={null}>
            <Scene modelUrl={modelUrl} side={sceneSide} />
          </Suspense>
        </Canvas>
      </div>

      <section
        ref={sectionRef}
        className="relative"
        style={{ background: "transparent", zIndex: 1 }}
      >
        {panels.map((p, i) => {
          const isLeft = panelSide(i) === "left";
          const isActive = i === activeIdx;
          return (
            <div
              key={i}
              ref={(el) => {
                panelRefs.current[i] = el;
              }}
              data-panel-idx={i}
              className="relative flex items-center"
              style={{ height: "100vh" }}
            >
              <div
                className="relative px-10 py-16"
                style={{
                  width: "60%",
                  height: "100%",
                  marginLeft: isLeft ? 0 : "40%",
                  display: "flex",
                  alignItems: "center",
                  background: isLeft
                    ? "linear-gradient(90deg, rgba(246,244,239,0.97) 0%, rgba(246,244,239,0.97) 55%, rgba(246,244,239,0) 100%)"
                    : "linear-gradient(90deg, rgba(246,244,239,0) 0%, rgba(246,244,239,0.97) 45%, rgba(246,244,239,0.97) 100%)",
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  transition: "filter 0.9s ease, opacity 0.9s ease",
                  filter: isActive ? "blur(0px)" : "blur(6px)",
                  opacity: isActive ? 1 : 0.4,
                }}
              >
                <div style={{ maxWidth: 540 }}>
                  <div
                    className="font-mono-tech text-[0.7rem] uppercase tracking-[0.2em] mb-5"
                    style={{ color: "#ff4f00" }}
                  >
                    {p.eyebrow}
                  </div>
                  <h2
                    className="font-display font-black uppercase leading-[0.92]"
                    style={{
                      fontSize: "clamp(2.4rem,5vw,4.5rem)",
                      color: "#1a1511",
                      letterSpacing: "-0.01em",
                      marginBottom: "1.6rem",
                      whiteSpace: "pre-line",
                    }}
                  >
                    {p.heading}
                  </h2>
                  <p
                    className="text-lg leading-relaxed"
                    style={{ color: "#4a3a2e", maxWidth: 460 }}
                  >
                    {p.body}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}
