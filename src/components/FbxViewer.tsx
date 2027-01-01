"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type FbxViewerProps = {
  modelUrl: string;
  label?: string;
  heightClass?: string;
  autoRotateSpeed?: number;
  initialRotation?: [number, number, number];
  variant?: "dark" | "studio";
};

const DEFAULT_ROTATION: [number, number, number] = [0, -Math.PI / 4, 0];

/**
 * Interactive Three.js FBX 3D viewer supporting both light cyclorama ("studio") and dark modes.
 * Lazy-loads the FBX binary only when scrolled into view and disposes WebGL resources on unmount.
 */
export default function FbxViewer({
  modelUrl,
  label = "Interactive 3D Model — Drag to Rotate",
  heightClass = "h-[360px] md:h-[480px]",
  autoRotateSpeed = 0.2,
  initialRotation = DEFAULT_ROTATION,
  variant = "dark",
}: FbxViewerProps) {
  const isStudio = variant === "studio";
  const [rotX, rotY, rotZ] = initialRotation;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [progressPct, setProgressPct] = useState<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setShouldLoad(true));
      return () => cancelAnimationFrame(id);
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          obs.disconnect();
        }
      },
      { rootMargin: "250px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!shouldLoad || !container) return;

    let cancelled = false;
    let settled = false;
    let animId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let controls: OrbitControls | null = null;
    let loadedGroup: THREE.Object3D | null = null;

    queueMicrotask(() => {
      if (!cancelled && !settled) {
        setStatus("loading");
        setProgressPct(0);
      }
    });

    try {
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 400;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      camera.position.set(0, 1.4, 5.2);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Studio + Vayu Drifters orange rim lighting
      scene.add(new THREE.AmbientLight(0xffffff, 0.75));
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
      keyLight.position.set(5, 6, 5);
      keyLight.castShadow = true;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xffffff, 0.65);
      fillLight.position.set(-5, 3, 2);
      scene.add(fillLight);

      const orangeRim = new THREE.DirectionalLight(0xff4f00, 1.1);
      orangeRim.position.set(-3, 2, -4);
      scene.add(orangeRim);

      const topSpot = new THREE.SpotLight(0xffffff, 0.9, 0, Math.PI / 4, 0.5);
      topSpot.position.set(0, 8, 0);
      scene.add(topSpot);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minPolarAngle = Math.PI / 5;
      controls.maxPolarAngle = Math.PI / 2;

      const loader = new FBXLoader();
      const encodedUrl = encodeURI(modelUrl);

      loader.load(
        encodedUrl,
        (object) => {
          if (cancelled) return;

          object.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              const isDarkAccent =
                mesh.name.toLowerCase().includes("ohv") ||
                mesh.name.toLowerCase().includes("text");
              mesh.material = new THREE.MeshStandardMaterial({
                color: new THREE.Color(
                  isDarkAccent ? "#161616" : isStudio ? "#5a606c" : "#9a9da3"
                ),
                metalness: isDarkAccent ? 0.35 : isStudio ? 0.72 : 0.85,
                roughness: isDarkAccent ? 0.75 : isStudio ? 0.34 : 0.28,
              });
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });

          // Normalize scale and center cleanly in the viewport
          object.rotation.set(rotX, rotY, rotZ);
          object.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(object);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const targetSize = 3.8;
          const scaleFactor = targetSize / maxDim;

          const wrapper = new THREE.Group();
          object.position.sub(center);
          wrapper.add(object);
          wrapper.scale.setScalar(scaleFactor);
          scene.add(wrapper);
          loadedGroup = wrapper;
          settled = true;
          setStatus("ready");
        },
        (evt) => {
          if (cancelled || !evt.total) return;
          setProgressPct(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        },
        () => {
          settled = true;
          if (!cancelled) setStatus("error");
        }
      );

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 400;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", handleResize);

      let prevTime = performance.now();
      const animate = (now: number) => {
        if (cancelled) return;
        animId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;
        if (loadedGroup) {
          loadedGroup.rotation.y += dt * autoRotateSpeed;
        }
        controls?.update();
        renderer?.render(scene, camera);
      };
      animId = requestAnimationFrame(animate);

      return () => {
        cancelled = true;
        cancelAnimationFrame(animId);
        window.removeEventListener("resize", handleResize);
        controls?.dispose();
        renderer?.dispose();
        container.innerHTML = "";
      };
    } catch {
      settled = true;
      queueMicrotask(() => {
        if (!cancelled) setStatus("error");
      });
      return () => {
        cancelled = true;
      };
    }
  }, [shouldLoad, modelUrl, autoRotateSpeed, rotX, rotY, rotZ, isStudio]);

  return (
    <div
      className={`relative w-full overflow-hidden ${
        isStudio ? "rounded-[18px]" : "rounded-lg border border-white/10"
      } ${heightClass}`}
      style={
        isStudio
          ? {
              background:
                "radial-gradient(ellipse at 50% 44%, #ffffff 0%, #f5f3ed 62%, #eae7de 100%)",
              border: "1px solid rgba(10,10,10,0.08)",
              boxShadow: "0 2px 6px rgba(10,10,10,0.04), 0 12px 32px rgba(10,10,10,0.06)",
            }
          : {
              background:
                "radial-gradient(ellipse at center, #1a1a2e 0%, #111118 45%, #09090d 75%, #000000 100%)",
            }
      }
    >
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {status === "loading" && (
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3"
          style={{ background: isStudio ? "rgba(248,245,236,0.68)" : "rgba(0,0,0,0.4)" }}
        >
          <div className="vd-spinner" style={{ width: 28, height: 28 }} />
          <span className="font-mono-tech text-[0.65rem] uppercase tracking-widest" style={{ color: "#FF4F00" }}>
            Loading 3D model{progressPct > 0 ? ` (${progressPct}%)` : "..."}
          </span>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <span
            className="font-mono-tech text-xs uppercase"
            style={{ color: isStudio ? "var(--ink-muted)" : "rgba(255,255,255,0.6)" }}
          >
            3D preview unavailable in this browser
          </span>
          <a
            href={encodeURI(modelUrl)}
            download
            className="font-mono-tech text-xs underline"
            style={{ color: "#FF4F00" }}
          >
            Download FBX Model
          </a>
        </div>
      )}

      {/* HUD label strip — frosted glass panel pinned to bottom */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0">
        <div
          style={{
            height: 1,
            background: isStudio
              ? "linear-gradient(90deg, rgba(255,79,0,0.5) 0%, rgba(10,10,10,0.06) 100%)"
              : "linear-gradient(90deg, rgba(255,79,0,0.65) 0%, rgba(255,79,0,0.08) 100%)",
          }}
        />
        <div
          className="px-4 py-2.5 flex items-center justify-between gap-3"
          style={{
            background: isStudio ? "rgba(255,255,255,0.88)" : "rgba(0,0,0,0.72)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-tech shrink-0 text-[0.55rem]" style={{ color: "#FF4F00", letterSpacing: "0.1em" }}>
              {"//"}
            </span>
            <span
              className="font-display text-[0.7rem] font-bold uppercase tracking-[0.12em] truncate"
              style={{ color: isStudio ? "var(--ink)" : "#ffffff" }}
            >
              {label}
            </span>
          </div>
          <span
            className="font-mono-tech text-[0.56rem] font-semibold uppercase tracking-widest shrink-0"
            style={{ color: "#FF4F00" }}
          >
            ↻ Orbit
          </span>
        </div>
      </div>
    </div>
  );
}
