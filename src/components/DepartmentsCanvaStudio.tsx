"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  Lock,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
  Unlock,
  Upload,
} from "lucide-react";
import RpmDepartmentDial from "./RpmDepartmentDial";
import {
  CREW_GALLERY_ASSETS,
  HARDWARE_GALLERY_ASSETS,
  type CrewCutout,
  type DepartmentSpecItem,
  type DepartmentsStudioConfig,
} from "@/lib/studioTypes";

type StudioAssetsMap = {
  crew: string[];
  components: string[];
  uploads: string[];
};

type SelectedLayerId =
  | `crew:${string}`
  | "kart"
  | "dial"
  | "card"
  | "stage"
  | null;

type DragMode =
  | {
      kind: "move";
      layerId: Exclude<SelectedLayerId, null | "stage">;
      startX: number;
      startY: number;
      snapshot: DepartmentsStudioConfig;
    }
  | {
      kind: "resize";
      layerId: Exclude<SelectedLayerId, null | "stage">;
      corner: "nw" | "ne" | "sw" | "se";
      startX: number;
      startY: number;
      centerX: number;
      centerY: number;
      startDist: number;
      snapshot: DepartmentsStudioConfig;
    };

type SelectionRect = {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  scaleText: string;
};

type Props = {
  initialConfig: DepartmentsStudioConfig;
  initialAssets: StudioAssetsMap;
};

const ARTBOARD_W = 1366;
const ARTBOARD_H = 740;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function cloneCfg(cfg: DepartmentsStudioConfig): DepartmentsStudioConfig {
  return JSON.parse(JSON.stringify(cfg)) as DepartmentsStudioConfig;
}

export default function DepartmentsCanvaStudio({ initialConfig, initialAssets }: Props) {
  const [config, setConfig] = useState<DepartmentsStudioConfig>(() => cloneCfg(initialConfig));
  const [assets, setAssets] = useState<StudioAssetsMap>(initialAssets);

  // History stacks for Ctrl+Z / Ctrl+Shift+Z
  const [past, setPast] = useState<DepartmentsStudioConfig[]>([]);
  const [future, setFuture] = useState<DepartmentsStudioConfig[]>([]);

  // Workspace view states
  const [editorState, setEditorState] = useState<"overview" | "focus">("overview");
  const [focusSlug, setFocusSlug] = useState<string>(
    initialConfig.departments[0]?.slug ?? "corporate"
  );
  const [selectedId, setSelectedId] = useState<SelectedLayerId>("kart");
  const [leftTab, setLeftTab] = useState<"layers" | "assets">("layers");

  const [showGrid, setShowGrid] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [zoomMode, setZoomMode] = useState<"fit" | 0.65 | 0.8 | 1>("fit");
  const [fitScale, setFitScale] = useState(0.68);
  const [hoveredDialSlug, setHoveredDialSlug] = useState<string | null>(null);

  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);
  const [selRect, setSelRect] = useState<SelectionRect | null>(null);

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState<string>("Ready — drag or resize any element like Canva");
  const [uploading, setUploading] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const artboardRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeDept: DepartmentSpecItem | null = useMemo(() => {
    if (editorState === "overview") return null;
    return (
      config.departments.find((d) => d.slug === focusSlug) ?? config.departments[0] ?? null
    );
  }, [editorState, focusSlug, config.departments]);

  const effectiveZoom = zoomMode === "fit" ? fitScale : zoomMode;

  const commitChange = useCallback(
    (updater: (draft: DepartmentsStudioConfig) => DepartmentsStudioConfig, recordHistory = true) => {
      setConfig((prev) => {
        const next = updater(cloneCfg(prev));
        if (recordHistory) {
          setPast((h) => [...h.slice(-24), prev]);
          setFuture([]);
        }
        return next;
      });
      setSaveState("idle");
    },
    []
  );

  const undo = useCallback(() => {
    setPast((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [config, ...f]);
      setConfig(previous);
      setStatusMessage("Undid last change");
      return h.slice(0, -1);
    });
  }, [config]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const [next, ...rest] = f;
      setPast((h) => [...h, config]);
      setConfig(next);
      setStatusMessage("Redid change");
      return rest;
    });
  }, [config]);

  const handleSave = useCallback(async () => {
    setSaveState("saving");
    try {
      const res = await fetch("/api/departments-layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveState("error");
        setStatusMessage(data.error || "Save failed");
        return;
      }
      setSaveState("saved");
      setStatusMessage("Saved to live website (/departments)");
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel("vayu_departments_studio");
        ch.postMessage({ type: "layout-saved", config });
        ch.close();
      }
    } catch (err) {
      setSaveState("error");
      setStatusMessage(err instanceof Error ? err.message : "Network save error");
    }
  }, [config]);

  const handleReset = useCallback(async () => {
    try {
      const res = await fetch("/api/departments-layout", { method: "DELETE" });
      const data = await res.json();
      if (data.config) {
        setPast((h) => [...h.slice(-24), config]);
        setFuture([]);
        setConfig(data.config as DepartmentsStudioConfig);
        setSaveState("saved");
        setStatusMessage("Reset studio layout to factory defaults");
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel("vayu_departments_studio");
          ch.postMessage({ type: "layout-saved", config: data.config });
          ch.close();
        }
      }
    } catch {
      setStatusMessage("Reset failed");
    }
  }, [config]);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "departmentsStudioLayout.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported departmentsStudioLayout.json");
  }, [config]);

  // Measure center workspace to fit 1366x740 artboard cleanly
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      const s = Math.min((r.width - 48) / ARTBOARD_W, (r.height - 48) / ARTBOARD_H);
      setFitScale(clamp(round2(s), 0.35, 1.0));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Recompute Canva selection overlay rectangle around active target element
  const measureSelectedBox = useCallback(() => {
    if (!selectedId || selectedId === "stage" || previewMode) {
      setSelRect(null);
      return;
    }
    const board = artboardRef.current;
    if (!board) {
      setSelRect(null);
      return;
    }
    const target = board.querySelector(`[data-canva-id="${selectedId}"]`) as HTMLElement | null;
    if (!target) {
      setSelRect(null);
      return;
    }
    const bRect = board.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const z = effectiveZoom || 1;
    const x = (tRect.left - bRect.left) / z;
    const y = (tRect.top - bRect.top) / z;
    const w = tRect.width / z;
    const h = tRect.height / z;

    let label = "Layer";
    let scaleText = "";
    if (selectedId === "kart") {
      label = "Rudra #02 Kart";
      const s = activeDept ? config.kart.focusScale : config.kart.overviewScale;
      scaleText = `${Math.round(w)}×${Math.round(h)}px · ${s.toFixed(2)}×`;
    } else if (selectedId === "dial") {
      label = activeDept ? "Compact RPM Dial" : "RPM Tachometer Dial";
      const s = activeDept ? config.dial.focusScale : config.dial.overviewScale;
      scaleText = `Hub ${activeDept ? config.dial.focusHubR : config.dial.overviewHubR}px · ${s.toFixed(2)}×`;
    } else if (selectedId === "card") {
      label = "Hardware Showcase Card";
      scaleText = `${Math.round(w)}×${Math.round(h)}px · ${config.card.scale.toFixed(2)}×`;
    } else if (selectedId.startsWith("crew:")) {
      const id = selectedId.slice(5);
      const m = config.crew.find((c) => c.id === id);
      label = m?.roleTag ?? id;
      const s = activeDept ? m?.focusScale ?? 1 : m?.baseScale ?? 1;
      scaleText = `${Math.round(w)}×${Math.round(h)}px · ${s.toFixed(2)}×`;
    }

    setSelRect({ x, y, w, h, label, scaleText });
  }, [selectedId, previewMode, effectiveZoom, activeDept, config]);

  useEffect(() => {
    const raf = requestAnimationFrame(measureSelectedBox);
    const t = setTimeout(measureSelectedBox, 120);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [measureSelectedBox, config, editorState, focusSlug, effectiveZoom, selectedId, previewMode]);

  // Global Pointer Move / Up for smooth dragging & corner handle scaling
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const stageEl = stageBoxRef.current;
      const stageRect = stageEl?.getBoundingClientRect();
      const stageW = stageRect ? stageRect.width / effectiveZoom : 760;
      const stageH = stageRect ? stageRect.height / effectiveZoom : 520;

      const dxCanvas = (e.clientX - d.startX) / effectiveZoom;
      const dyCanvas = (e.clientY - d.startY) / effectiveZoom;
      const isFocus = editorState === "focus";

      if (d.kind === "move") {
        setConfig(() => {
          const next = cloneCfg(d.snapshot);
          if (d.layerId === "kart") {
            const dxPct = (dxCanvas / stageW) * 100;
            const dyPct = (-dyCanvas / stageH) * 100;
            const baseL = isFocus ? d.snapshot.kart.focusLeftPct : d.snapshot.kart.overviewLeftPct;
            const baseB = isFocus ? d.snapshot.kart.focusBottomPct : d.snapshot.kart.overviewBottomPct;
            let nl = round2(clamp(baseL + dxPct, 5, 95));
            const nb = round2(clamp(baseB + dyPct, -12, 65));
            if (Math.abs(nl - 50) < 1.1) {
              nl = 50;
              setSnapGuideX(50);
            } else {
              setSnapGuideX(null);
            }
            setSnapGuideY(Math.abs(nb - 2) < 0.7 ? 2 : null);
            if (isFocus) {
              next.kart.focusLeftPct = nl;
              next.kart.focusBottomPct = nb;
            } else {
              next.kart.overviewLeftPct = nl;
              next.kart.overviewBottomPct = nb;
            }
          } else if (d.layerId.startsWith("crew:")) {
            const id = d.layerId.slice(5);
            const idx = next.crew.findIndex((c) => c.id === id);
            if (idx >= 0) {
              const prevC = d.snapshot.crew[idx];
              const dxPct = (dxCanvas / stageW) * 100;
              const dyPct = (-dyCanvas / stageH) * 100;
              const baseL = isFocus ? prevC.focusLeftPct : prevC.overviewLeftPct;
              const baseB = isFocus ? prevC.focusBottomPct : prevC.overviewBottomPct;
              let nl = round2(clamp(baseL + dxPct, 2, 98));
              let nb = round2(clamp(baseB + dyPct, -15, 65));
              if (Math.abs(nb - 3) < 0.7) {
                nb = 3;
                setSnapGuideY(3);
              } else {
                setSnapGuideY(null);
              }
              if (Math.abs(nl - 50) < 1.1) {
                nl = 50;
                setSnapGuideX(50);
              } else {
                setSnapGuideX(null);
              }
              if (isFocus) {
                next.crew[idx].focusLeftPct = nl;
                next.crew[idx].focusBottomPct = nb;
              } else {
                next.crew[idx].overviewLeftPct = nl;
                next.crew[idx].overviewBottomPct = nb;
              }
            }
          } else if (d.layerId === "dial") {
            if (isFocus) {
              next.dial.focusOffsetX = Math.round(clamp(d.snapshot.dial.focusOffsetX + dxCanvas, -180, 180));
              next.dial.focusOffsetY = Math.round(clamp(d.snapshot.dial.focusOffsetY + dyCanvas, -180, 180));
            } else {
              next.dial.overviewOffsetX = Math.round(clamp(d.snapshot.dial.overviewOffsetX + dxCanvas, -220, 220));
              next.dial.overviewOffsetY = Math.round(clamp(d.snapshot.dial.overviewOffsetY + dyCanvas, -180, 180));
            }
          } else if (d.layerId === "card") {
            next.card.offsetX = Math.round(clamp(d.snapshot.card.offsetX + dxCanvas, -180, 160));
            next.card.offsetY = Math.round(clamp(d.snapshot.card.offsetY + dyCanvas, -150, 150));
          }
          return next;
        });
      } else if (d.kind === "resize") {
        const curDist = Math.hypot(e.clientX - d.centerX, e.clientY - d.centerY);
        const factor = clamp(curDist / Math.max(24, d.startDist), 0.35, 2.3);
        setConfig(() => {
          const next = cloneCfg(d.snapshot);
          if (d.layerId === "kart") {
            const orig = isFocus ? d.snapshot.kart.focusScale : d.snapshot.kart.overviewScale;
            const ns = round2(clamp(orig * factor, 0.4, 2.2));
            if (isFocus) next.kart.focusScale = ns;
            else next.kart.overviewScale = ns;
          } else if (d.layerId.startsWith("crew:")) {
            const id = d.layerId.slice(5);
            const idx = next.crew.findIndex((c) => c.id === id);
            if (idx >= 0) {
              const orig = isFocus ? d.snapshot.crew[idx].focusScale : d.snapshot.crew[idx].baseScale;
              const ns = round2(clamp(orig * factor, 0.45, 1.8));
              if (isFocus) next.crew[idx].focusScale = ns;
              else next.crew[idx].baseScale = ns;
            }
          } else if (d.layerId === "dial") {
            const orig = isFocus ? d.snapshot.dial.focusScale : d.snapshot.dial.overviewScale;
            const ns = round2(clamp(orig * factor, 0.55, 1.65));
            if (isFocus) next.dial.focusScale = ns;
            else next.dial.overviewScale = ns;
          } else if (d.layerId === "card") {
            next.card.scale = round2(clamp(d.snapshot.card.scale * factor, 0.65, 1.45));
          }
          return next;
        });
      }
      setSaveState("idle");
    };

    const onUp = () => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;
      setSnapGuideX(null);
      setSnapGuideY(null);
      setPast((h) => [...h.slice(-24), d.snapshot]);
      setFuture([]);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [effectiveZoom, editorState]);

  // Keyboard shortcuts (Undo, Redo, Save, Arrows, Flip, Z-order)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT") {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          handleSave();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
        return;
      }
      if (e.key === "Escape") {
        if (previewMode) setPreviewMode(false);
        else setSelectedId(null);
        return;
      }

      if (!selectedId || selectedId === "stage") return;
      const isFocus = editorState === "focus";
      const pctStep = e.shiftKey ? 1.5 : 0.35;
      const pxStep = e.shiftKey ? 12 : 2;

      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        const dy = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
        commitChange((draft) => {
          if (selectedId === "kart" && !draft.kart.locked) {
            if (isFocus) {
              draft.kart.focusLeftPct = round2(draft.kart.focusLeftPct + dx * pctStep);
              draft.kart.focusBottomPct = round2(draft.kart.focusBottomPct + dy * pctStep);
            } else {
              draft.kart.overviewLeftPct = round2(draft.kart.overviewLeftPct + dx * pctStep);
              draft.kart.overviewBottomPct = round2(draft.kart.overviewBottomPct + dy * pctStep);
            }
          } else if (selectedId.startsWith("crew:")) {
            const idx = draft.crew.findIndex((c) => c.id === selectedId.slice(5));
            if (idx >= 0 && !draft.crew[idx].locked) {
              if (isFocus) {
                draft.crew[idx].focusLeftPct = round2(draft.crew[idx].focusLeftPct + dx * pctStep);
                draft.crew[idx].focusBottomPct = round2(draft.crew[idx].focusBottomPct + dy * pctStep);
              } else {
                draft.crew[idx].overviewLeftPct = round2(draft.crew[idx].overviewLeftPct + dx * pctStep);
                draft.crew[idx].overviewBottomPct = round2(draft.crew[idx].overviewBottomPct + dy * pctStep);
              }
            }
          } else if (selectedId === "dial") {
            if (isFocus) {
              draft.dial.focusOffsetX += dx * pxStep;
              draft.dial.focusOffsetY -= dy * pxStep;
            } else {
              draft.dial.overviewOffsetX += dx * pxStep;
              draft.dial.overviewOffsetY -= dy * pxStep;
            }
          } else if (selectedId === "card") {
            draft.card.offsetX += dx * pxStep;
            draft.card.offsetY -= dy * pxStep;
          }
          return draft;
        });
      }

      if (e.key === "]" || e.key === "[") {
        const delta = e.key === "]" ? 1 : -1;
        commitChange((draft) => {
          if (selectedId === "kart") {
            if (isFocus) draft.kart.focusZIndex = clamp(draft.kart.focusZIndex + delta, 1, 35);
            else draft.kart.overviewZIndex = clamp(draft.kart.overviewZIndex + delta, 1, 35);
          } else if (selectedId.startsWith("crew:")) {
            const idx = draft.crew.findIndex((c) => c.id === selectedId.slice(5));
            if (idx >= 0) draft.crew[idx].zIndex = clamp(draft.crew[idx].zIndex + delta, 1, 35);
          }
          return draft;
        });
      }

      if (e.key.toLowerCase() === "h") {
        commitChange((draft) => {
          if (selectedId === "kart") {
            if (isFocus) draft.kart.focusFlipX = !draft.kart.focusFlipX;
            else draft.kart.overviewFlipX = !draft.kart.overviewFlipX;
          } else if (selectedId.startsWith("crew:")) {
            const idx = draft.crew.findIndex((c) => c.id === selectedId.slice(5));
            if (idx >= 0) draft.crew[idx].flipX = !draft.crew[idx].flipX;
          }
          return draft;
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, editorState, previewMode, commitChange, handleSave, undo, redo]);

  const startMove = (e: React.PointerEvent, layerId: Exclude<SelectedLayerId, null | "stage">) => {
    if (previewMode) return;
    e.stopPropagation();
    setSelectedId(layerId);

    // Check lock before initiating drag
    if (layerId === "kart" && config.kart.locked) return;
    if (layerId.startsWith("crew:")) {
      const m = config.crew.find((c) => c.id === layerId.slice(5));
      if (m?.locked) return;
    }

    dragRef.current = {
      kind: "move",
      layerId,
      startX: e.clientX,
      startY: e.clientY,
      snapshot: cloneCfg(config),
    };
  };

  const startResize = (
    e: React.PointerEvent,
    corner: "nw" | "ne" | "sw" | "se"
  ) => {
    if (!selectedId || selectedId === "stage" || !selRect) return;
    e.stopPropagation();
    const board = artboardRef.current;
    if (!board) return;
    const bRect = board.getBoundingClientRect();
    const centerX = bRect.left + (selRect.x + selRect.w / 2) * effectiveZoom;
    const centerY = bRect.top + (selRect.y + selRect.h / 2) * effectiveZoom;
    const startDist = Math.hypot(e.clientX - centerX, e.clientY - centerY);

    dragRef.current = {
      kind: "resize",
      layerId: selectedId,
      corner,
      startX: e.clientX,
      startY: e.clientY,
      centerX,
      centerY,
      startDist,
      snapshot: cloneCfg(config),
    };
  };

  const handleUploadFile = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/departments-upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setStatusMessage(data.error || "Upload failed");
        return;
      }
      const newUrl = String(data.url);
      setAssets((prev) => ({ ...prev, uploads: [newUrl, ...prev.uploads] }));
      applyAssetToSelection(newUrl);
      setStatusMessage(`Uploaded ${file.name} and applied to selection`);
    } catch {
      setStatusMessage("Upload error");
    } finally {
      setUploading(false);
    }
  };

  const applyAssetToSelection = (url: string) => {
    commitChange((draft) => {
      if (selectedId === "kart") {
        draft.kart.image = url;
      } else if (selectedId?.startsWith("crew:")) {
        const idx = draft.crew.findIndex((c) => c.id === selectedId.slice(5));
        if (idx >= 0) draft.crew[idx].image = url;
      } else if (activeDept) {
        const dIdx = draft.departments.findIndex((d) => d.slug === activeDept.slug);
        if (dIdx >= 0) draft.departments[dIdx].componentImage = url;
      } else {
        draft.kart.image = url;
      }
      return draft;
    });
  };

  const nudgeLayerZ = (id: Exclude<SelectedLayerId, null | "stage">, delta: number) => {
    commitChange((draft) => {
      if (id === "kart") {
        if (editorState === "focus") draft.kart.focusZIndex = clamp(draft.kart.focusZIndex + delta, 1, 40);
        else draft.kart.overviewZIndex = clamp(draft.kart.overviewZIndex + delta, 1, 40);
      } else if (id.startsWith("crew:")) {
        const idx = draft.crew.findIndex((c) => c.id === id.slice(5));
        if (idx >= 0) draft.crew[idx].zIndex = clamp(draft.crew[idx].zIndex + delta, 1, 40);
      }
      return draft;
    });
  };

  const toggleVisibility = (id: Exclude<SelectedLayerId, null | "stage">) => {
    commitChange((draft) => {
      if (id === "kart") draft.kart.visible = !draft.kart.visible;
      else if (id.startsWith("crew:")) {
        const idx = draft.crew.findIndex((c) => c.id === id.slice(5));
        if (idx >= 0) draft.crew[idx].visible = draft.crew[idx].visible === false ? true : false;
      }
      return draft;
    });
  };

  const toggleLock = (id: Exclude<SelectedLayerId, null | "stage">) => {
    commitChange((draft) => {
      if (id === "kart") draft.kart.locked = !draft.kart.locked;
      else if (id.startsWith("crew:")) {
        const idx = draft.crew.findIndex((c) => c.id === id.slice(5));
        if (idx >= 0) draft.crew[idx].locked = !draft.crew[idx].locked;
      }
      return draft;
    });
  };

  const selectedCrew: CrewCutout | null =
    selectedId?.startsWith("crew:")
      ? config.crew.find((c) => c.id === selectedId.slice(5)) ?? null
      : null;

  const isFocusMode = editorState === "focus" && activeDept !== null;
  const totalCountLabel = String(config.departments.length).padStart(2, "0");

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ background: "#141417", color: "#f4f4f5" }}
    >
      {/* ── TOP CANVA STUDIO ACTION BAR ── */}
      <header
        className="shrink-0 h-13 px-2.5 flex items-center justify-between gap-2 border-b overflow-x-auto"
        style={{ background: "#0e0e11", borderColor: "rgba(255,255,255,0.1)" }}
      >
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <Link
            href="/departments"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-white/10"
            style={{ color: "#e4e4e7" }}
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" style={{ color: "#FF4F00" }} />
            <span>Back</span>
          </Link>

          <div className="h-4 w-px bg-white/15 shrink-0" />

          <div className="hidden xl:flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: "#FF4F00" }} />
            <span className="font-mono-tech text-[10.5px] font-bold tracking-[0.12em] uppercase">
              Vayu Studio
            </span>
          </div>

          {/* State 1 / State 2 Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg shrink-0"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <button
              type="button"
              onClick={() => {
                setEditorState("overview");
                if (selectedId === "card") setSelectedId("kart");
              }}
              className="px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
              style={{
                background: editorState === "overview" ? "#FF4F00" : "transparent",
                color: editorState === "overview" ? "#fff" : "#a1a1aa",
              }}
            >
              State 1 · Full Crew
            </button>
            <button
              type="button"
              onClick={() => setEditorState("focus")}
              className="px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
              style={{
                background: editorState === "focus" ? "#FF4F00" : "transparent",
                color: editorState === "focus" ? "#fff" : "#a1a1aa",
              }}
            >
              State 2 · Dept Focus
            </button>
          </div>

          {editorState === "focus" && (
            <select
              value={focusSlug}
              onChange={(e) => setFocusSlug(e.target.value)}
              className="max-w-[165px] truncate px-2 py-1 rounded-lg text-[11px] font-medium bg-zinc-900 border border-white/15 text-white focus:outline-none shrink-0"
              aria-label="Active department in State 2"
            >
              {config.departments.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.code} {d.name} ({d.hodName})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Center Undo/Redo + Guides + Zoom */}
        <div className="hidden lg:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Shift+Z)"
            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer shrink-0"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-white/15 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              background: showGrid ? "rgba(255,79,0,0.2)" : "rgba(255,255,255,0.06)",
              color: showGrid ? "#ff8b54" : "#a1a1aa",
            }}
          >
            <Grid3X3 className="w-3 h-3 shrink-0" />
            Guides
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              background: previewMode ? "#ffffff" : "rgba(255,255,255,0.06)",
              color: previewMode ? "#09090b" : "#a1a1aa",
            }}
          >
            <Eye className="w-3 h-3 shrink-0" />
            {previewMode ? "Previewing" : "Hide Handles"}
          </button>

          <select
            value={String(zoomMode)}
            onChange={(e) => {
              const v = e.target.value;
              setZoomMode(v === "fit" ? "fit" : (Number(v) as 0.65 | 0.8 | 1));
            }}
            className="px-2 py-1 rounded-lg text-[11px] bg-zinc-900 border border-white/15 text-zinc-200 cursor-pointer shrink-0"
            aria-label="Canvas Zoom"
          >
            <option value="fit">Fit ({Math.round(fitScale * 100)}%)</option>
            <option value="0.65">65%</option>
            <option value="0.8">80%</option>
            <option value="1">100%</option>
          </select>
        </div>

        {/* Right Save + Live Preview Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleExportJson}
            title="Download Layout JSON"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-white/8 hover:bg-white/14 text-zinc-200 cursor-pointer"
          >
            <Download className="w-3 h-3 shrink-0" />
            JSON
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reset to default layout"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-white/8 hover:bg-white/14 text-zinc-300 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span className="hidden md:inline">Reset</span>
          </button>
          <a
            href="/departments"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-white/8 hover:bg-white/14 text-zinc-200"
          >
            Live
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={saveState === "saving"}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              background: saveState === "saved" ? "#16a34a" : "#FF4F00",
              color: "#ffffff",
            }}
          >
            {saveState === "saved" ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Save className="w-3.5 h-3.5 shrink-0" />}
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
              ? "Saved Live!"
              : "Save to Site"}
          </button>
        </div>
      </header>

      {/* ── MAIN 3-PANE CANVA WORKSPACE ── */}
      <div className="flex-1 min-h-0 flex">
        {/* ── LEFT PANE: LAYERS + ASSET GALLERY & UPLOAD ── */}
        <aside
          className="shrink-0 w-[245px] border-r flex flex-col min-h-0"
          style={{ background: "#111114", borderColor: "rgba(255,255,255,0.09)" }}
        >
          <div className="grid grid-cols-2 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <button
              type="button"
              onClick={() => setLeftTab("layers")}
              className="py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                color: leftTab === "layers" ? "#fff" : "#71717a",
                borderBottom: leftTab === "layers" ? "2px solid #FF4F00" : "2px solid transparent",
              }}
            >
              <Layers className="w-3.5 h-3.5" />
              Layers
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("assets")}
              className="py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                color: leftTab === "assets" ? "#fff" : "#71717a",
                borderBottom: leftTab === "assets" ? "2px solid #FF4F00" : "2px solid transparent",
              }}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Images
            </button>
          </div>

          {leftTab === "layers" ? (
            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {/* Kart Layer */}
              <div
                onClick={() => setSelectedId("kart")}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors"
                style={{
                  background: selectedId === "kart" ? "rgba(255,79,0,0.16)" : "rgba(255,255,255,0.04)",
                  border:
                    selectedId === "kart"
                      ? "1px solid rgba(255,79,0,0.65)"
                      : "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={config.kart.image} alt="" className="w-7 h-5 object-contain shrink-0" />
                  <div className="truncate">
                    <div className="text-[11.5px] font-semibold text-white truncate">Rudra #02 Kart</div>
                    <div className="font-mono-tech text-[9.5px] text-zinc-400">
                      Z {isFocusMode ? config.kart.focusZIndex : config.kart.overviewZIndex} ·{" "}
                      {(isFocusMode ? config.kart.focusScale : config.kart.overviewScale).toFixed(2)}×
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => toggleVisibility("kart")}
                    className="p-1 rounded hover:bg-white/10 text-zinc-400 cursor-pointer"
                    title="Show / Hide"
                  >
                    {config.kart.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLock("kart")}
                    className="p-1 rounded hover:bg-white/10 text-zinc-400 cursor-pointer"
                    title="Lock / Unlock"
                  >
                    {config.kart.locked ? <Lock className="w-3 h-3 text-orange-400" /> : <Unlock className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* RPM Dial Layer */}
              <div
                onClick={() => setSelectedId("dial")}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer"
                style={{
                  background: selectedId === "dial" ? "rgba(255,79,0,0.16)" : "rgba(255,255,255,0.04)",
                  border:
                    selectedId === "dial"
                      ? "1px solid rgba(255,79,0,0.65)"
                      : "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <div className="truncate">
                  <div className="text-[11.5px] font-semibold text-white truncate">RPM Dial Selector</div>
                  <div className="font-mono-tech text-[9.5px] text-zinc-400">
                    Hub {isFocusMode ? config.dial.focusHubR : config.dial.overviewHubR}px ·{" "}
                    {(isFocusMode ? config.dial.focusScale : config.dial.overviewScale).toFixed(2)}×
                  </div>
                </div>
              </div>

              {/* Card Layer (State 2) */}
              {isFocusMode && (
                <div
                  onClick={() => setSelectedId("card")}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer"
                  style={{
                    background: selectedId === "card" ? "rgba(255,79,0,0.16)" : "rgba(255,255,255,0.04)",
                    border:
                      selectedId === "card"
                        ? "1px solid rgba(255,79,0,0.65)"
                        : "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  <div className="truncate">
                    <div className="text-[11.5px] font-semibold text-white truncate">
                      Hardware Card ({activeDept.name})
                    </div>
                    <div className="font-mono-tech text-[9.5px] text-zinc-400">
                      Scale {config.card.scale.toFixed(2)}× · Img {config.card.partScale.toFixed(2)}×
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 pb-1 px-1 flex items-center justify-between">
                <span className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
                  Crew Cutouts ({config.crew.length})
                </span>
              </div>

              {/* All 6 Crew Cutouts */}
              {config.crew.map((m) => {
                const isSel = selectedId === `crew:${m.id}`;
                const isHodForActive = activeDept?.hodMemberId === m.id;
                const dimmedInFocus = isFocusMode && !isHodForActive;
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedId(`crew:${m.id}`)}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer"
                    style={{
                      background: isSel ? "#2c170f" : "#17181d",
                      border: isSel ? "1px solid rgba(255,79,0,0.65)" : "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.image}
                        alt=""
                        className="w-6 h-7 object-contain shrink-0"
                        style={{ opacity: dimmedInFocus ? 0.45 : 1 }}
                      />
                      <div className="truncate">
                        <div
                          className="text-[11px] font-semibold truncate"
                          style={{ color: dimmedInFocus ? "#71717a" : "#ffffff" }}
                        >
                          {m.roleTag}
                        </div>
                        <div
                          className="font-mono-tech text-[9.5px]"
                          style={{ color: dimmedInFocus ? "#52525b" : "#a1a1aa" }}
                        >
                          Z {m.zIndex} · {(isFocusMode ? m.focusScale : m.baseScale).toFixed(2)}×
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(`crew:${m.id}`)}
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 cursor-pointer"
                      >
                        {m.visible === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleLock(`crew:${m.id}`)}
                        className="p-1 rounded hover:bg-white/10 text-zinc-400 cursor-pointer"
                      >
                        {m.locked ? <Lock className="w-3 h-3 text-orange-400" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Stage Headings Shortcut */}
              <div
                onClick={() => setSelectedId("stage")}
                className="mt-2 px-2.5 py-2 rounded-lg cursor-pointer text-[11px] font-medium"
                style={{
                  background: selectedId === "stage" ? "rgba(255,79,0,0.16)" : "rgba(255,255,255,0.03)",
                  border:
                    selectedId === "stage"
                      ? "1px solid rgba(255,79,0,0.65)"
                      : "1px solid rgba(255,255,255,0.05)",
                }}
              >
                Title &amp; Page Copy
              </div>
            </div>
          ) : (
            /* ── ASSETS / UPLOAD TAB ── */
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadFile(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full py-2.5 px-3 rounded-xl border border-dashed flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition-colors hover:bg-white/5"
                  style={{ borderColor: "rgba(255,79,0,0.6)", color: "#ff8c57" }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading PNG..." : "Upload New PNG / JPG"}
                </button>
                <p className="text-[10px] text-zinc-500 mt-1.5 leading-snug">
                  Select any element on canvas first, then click any cutout below (or upload a PNG) to swap its image!
                </p>
              </div>

              {assets.uploads.length > 0 && (
                <div>
                  <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                    Your Uploads
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {assets.uploads.map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => applyAssetToSelection(url)}
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 aspect-square flex items-center justify-center cursor-pointer"
                        title={`Apply ${url}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" className="max-h-full max-w-full object-contain" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                  Crew Cutouts
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {Array.from(new Set([...assets.crew, ...CREW_GALLERY_ASSETS])).map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => applyAssetToSelection(url)}
                      className="p-1 rounded-lg bg-zinc-900 hover:bg-white/15 border border-white/10 aspect-[3/4] flex items-center justify-center cursor-pointer"
                      title={url}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="max-h-full max-w-full object-contain" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-zinc-400 mb-2">
                  Kart &amp; Hardware PNGs
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {Array.from(new Set([...assets.components, ...HARDWARE_GALLERY_ASSETS])).map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => applyAssetToSelection(url)}
                      className="p-1.5 rounded-lg bg-white/8 hover:bg-white/18 border border-white/10 aspect-[4/3] flex items-center justify-center cursor-pointer"
                      title={url}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="max-h-full max-w-full object-contain" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* ── CENTER CANVA ARTBOARD WORKSPACE ── */}
        <main
          ref={viewportRef}
          onClick={() => setSelectedId(null)}
          className="flex-1 min-w-0 min-h-0 relative overflow-auto flex items-center justify-center p-6"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, #232329 0%, #17171b 100%)",
          }}
        >
          {/* Artboard Outer Shell (scaled neatly via zoom) */}
          <div
            style={{
              width: Math.round(ARTBOARD_W * effectiveZoom),
              height: Math.round(ARTBOARD_H * effectiveZoom),
              position: "relative",
              flexShrink: 0,
            }}
          >
            <div
              ref={artboardRef}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: ARTBOARD_W,
                height: ARTBOARD_H,
                transform: `scale(${effectiveZoom})`,
                transformOrigin: "top left",
                background:
                  "radial-gradient(ellipse 78% 70% at 40% 42%, #ffffff 0%, #f5f3ed 55%, #ebe8de 100%)",
                boxShadow: "0 28px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.12)",
                borderRadius: 12,
                overflow: "hidden",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              {/* Simulated Navbar Bar Top Reference */}
              <div
                className="shrink-0 h-[56px] px-7 flex items-center justify-between pointer-events-none"
                style={{
                  borderBottom: "1px solid rgba(10,10,10,0.06)",
                  background: "rgba(239,237,230,0.7)",
                }}
              >
                <span className="font-sans text-xs font-bold" style={{ color: "#0a0a0a" }}>
                  Vayu Drifters
                </span>
                <div
                  className="px-3.5 py-1 rounded-full font-sans text-[11px] font-semibold"
                  style={{ background: "#0a0a0a", color: "#ffffff" }}
                >
                  + Join Team · Explore Specs
                </div>
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-zinc-500">
                  Artboard 1366×740
                </span>
              </div>

              {/* Optional Canva Alignment Grid Overlay */}
              {showGrid && !previewMode && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 z-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(255,79,0,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,79,0,0.045) 1px, transparent 1px)",
                    backgroundSize: "68px 68px",
                  }}
                />
              )}

              {/* Stage Inner Wrapper matching live DepartmentsStage */}
              <div className="relative z-10 w-full flex-1 min-h-0 flex flex-col justify-between pl-20 pr-6 pt-3 pb-3">
                {/* Wordmark Title */}
                <div
                  onClick={() => setSelectedId("stage")}
                  className="shrink-0 cursor-pointer"
                  style={{
                    opacity: isFocusMode ? 0.65 : 1,
                    transform: isFocusMode ? "translateY(-2px) scale(0.96)" : "none",
                    transformOrigin: "left top",
                  }}
                >
                  <div className="flex items-center gap-2.5 mb-0.5">
                    <span className="vd-wordmark-thin text-[0.68rem] tracking-[0.2em]" style={{ color: "#0a0a0a" }}>
                      {config.stage.headerEyebrow}
                    </span>
                    <span
                      className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: isFocusMode ? "#FF4F00" : "#52525b" }}
                    >
                      {isFocusMode
                        ? `${activeDept.code} / ${activeDept.name}`
                        : config.stage.headerSubtitle}
                    </span>
                  </div>
                  <h1 className="vd-wordmark-pixel tracking-tight leading-none text-[2.25rem]" style={{ color: "#0a0a0a" }}>
                    {config.stage.headerTitle}
                  </h1>
                </div>

                {/* Live Interactive Grid matching State 1 or State 2 */}
                <div
                  className={
                    isFocusMode
                      ? "flex-1 min-h-0 grid grid-cols-[1.06fr_0.72fr_0.92fr] items-center gap-2 py-1"
                      : "flex-1 min-h-0 grid grid-cols-[1.46fr_0.94fr] items-center gap-2 py-0.5"
                  }
                >
                  {/* Left Stage Box */}
                  <div
                    ref={stageBoxRef}
                    className="relative w-full h-[505px]"
                  >
                    {/* Magnetic Snap Hairline Guides */}
                    {snapGuideX !== null && !previewMode && (
                      <div
                        className="pointer-events-none absolute top-0 bottom-0 w-px z-40"
                        style={{
                          left: `${snapGuideX}%`,
                          borderLeft: "1.5px dashed #FF4F00",
                        }}
                      />
                    )}
                    {snapGuideY !== null && !previewMode && (
                      <div
                        className="pointer-events-none absolute left-0 right-0 h-px z-40"
                        style={{
                          bottom: `${snapGuideY}%`,
                          borderBottom: "1.5px dashed #FF4F00",
                        }}
                      />
                    )}

                    {/* Crew Elements (Clickable + Draggable!) */}
                    {config.crew
                      .filter((m) => m.visible !== false)
                      .map((member) => {
                        const isHod = activeDept?.hodMemberId === member.id;
                        const hiddenInFocus = isFocusMode && !isHod;
                        if (hiddenInFocus) return null;

                        const leftPct = isFocusMode ? member.focusLeftPct : member.overviewLeftPct;
                        const bottomPct = isFocusMode ? member.focusBottomPct : member.overviewBottomPct;
                        const scale = isFocusMode ? member.focusScale : member.baseScale;
                        const flipScale = member.flipX ? -1 : 1;
                        const rot = member.rotationDeg ?? 0;

                        return (
                          <div
                            key={member.id}
                            data-canva-id={`crew:${member.id}`}
                            onPointerDown={(e) => startMove(e, `crew:${member.id}`)}
                            className="absolute flex flex-col items-center w-max cursor-grab active:cursor-grabbing"
                            style={{
                              left: `${leftPct}%`,
                              bottom: `${bottomPct}%`,
                              height: "84%",
                              width: "max-content",
                              zIndex: isHod ? 10 : member.zIndex,
                              transform: `translate3d(-50%, 0, 0) rotate(${rot}deg) scale(${(scale * flipScale).toFixed(3)}, ${scale.toFixed(3)})`,
                              transformOrigin: "bottom center",
                              filter: "drop-shadow(0 8px 14px rgba(10,10,10,0.09))",
                            }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={member.image}
                              alt={member.roleTag}
                              draggable={false}
                              className="h-full w-auto max-w-none object-contain select-none pointer-events-none"
                            />
                          </div>
                        );
                      })}

                    {/* Kart Element (Clickable + Draggable!) */}
                    {config.kart.visible !== false && (
                      <div
                        data-canva-id="kart"
                        onPointerDown={(e) => startMove(e, "kart")}
                        className="absolute flex flex-col items-center cursor-grab active:cursor-grabbing"
                        style={{
                          left: `${isFocusMode ? config.kart.focusLeftPct : config.kart.overviewLeftPct}%`,
                          bottom: `${isFocusMode ? config.kart.focusBottomPct : config.kart.overviewBottomPct}%`,
                          zIndex: isFocusMode ? config.kart.focusZIndex : config.kart.overviewZIndex,
                          width: isFocusMode
                            ? `clamp(290px, ${config.kart.focusWidthPct}%, ${config.kart.focusMaxWidthPx}px)`
                            : `clamp(340px, ${config.kart.overviewWidthPct}%, ${config.kart.overviewMaxWidthPx}px)`,
                          transform: `translate3d(-50%, 0, 0) rotate(${isFocusMode ? config.kart.focusRotationDeg : config.kart.overviewRotationDeg}deg) scale(${
                            (isFocusMode ? config.kart.focusScale : config.kart.overviewScale) *
                            ((isFocusMode ? config.kart.focusFlipX : config.kart.overviewFlipX) ? -1 : 1)
                          }, ${isFocusMode ? config.kart.focusScale : config.kart.overviewScale})`,
                          transformOrigin: "bottom center",
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={config.kart.image}
                          alt="Rudra #02 Kart"
                          draggable={false}
                          className="w-full h-auto object-contain select-none pointer-events-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Right / Center RPM Dial (Clickable + Draggable!) */}
                  {!isFocusMode ? (
                    <div
                      className="flex items-center justify-end pr-1"
                    >
                      <div
                        data-canva-id="dial"
                        onPointerDown={(e) => startMove(e, "dial")}
                        className="cursor-grab active:cursor-grabbing"
                      >
                        <RpmDepartmentDial
                          variant="full"
                          dialConfig={config.dial}
                          departments={config.departments}
                          activeSlug={null}
                          hoveredSlug={hoveredDialSlug}
                          onHoverSlug={setHoveredDialSlug}
                          onSelect={(d) => {
                            setFocusSlug(d.slug);
                            setEditorState("focus");
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-center">
                        <div
                          data-canva-id="dial"
                          onPointerDown={(e) => startMove(e, "dial")}
                          className="cursor-grab active:cursor-grabbing"
                        >
                          <RpmDepartmentDial
                            variant="compact"
                            dialConfig={config.dial}
                            departments={config.departments}
                            activeSlug={activeDept.slug}
                            hoveredSlug={hoveredDialSlug}
                            onHoverSlug={setHoveredDialSlug}
                            onSelect={(d) => setFocusSlug(d.slug)}
                            onResetOverview={() => setEditorState("overview")}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end">
                        <article
                          data-canva-id="card"
                          onPointerDown={(e) => startMove(e, "card")}
                          className="relative w-full overflow-hidden flex flex-col justify-between p-6 min-h-[430px] cursor-grab active:cursor-grabbing"
                          style={{
                            maxWidth: `${config.card.maxWidthPx}px`,
                            transform: `translate3d(${config.card.offsetX}px, ${config.card.offsetY}px, 0) scale(${config.card.scale})`,
                            transformOrigin: "center center",
                            borderRadius: 26,
                            background: `linear-gradient(142deg, rgba(255,255,255,${config.card.glassOpacity}) 0%, rgba(255,255,255,${Math.max(0.55, config.card.glassOpacity - 0.18).toFixed(2)}) 54%, rgba(255,255,255,${Math.max(0.65, config.card.glassOpacity - 0.08).toFixed(2)}) 100%)`,
                            backdropFilter: "blur(30px) saturate(1.85) brightness(1.03)",
                            border: "1px solid rgba(255,255,255,0.92)",
                            boxShadow:
                              "0 1.5px 0 rgba(255,255,255,1) inset, 1.5px 0 0 rgba(255,255,255,0.7) inset, 0 22px 54px rgba(10,10,10,0.09), 0 4px 16px rgba(255,79,0,0.06)",
                          }}
                        >
                          <div
                            aria-hidden
                            className="pointer-events-none absolute -bottom-24 -right-20 w-72 h-64 rounded-full"
                            style={{
                              background: `radial-gradient(ellipse at center, rgba(255,79,0,${config.card.glowOpacity}) 0%, transparent 72%)`,
                              filter: "blur(16px)",
                            }}
                          />
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-black/10">
                              <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#FF4F00" }} />
                              <span className="font-mono-tech text-[9.5px] font-bold uppercase tracking-[0.13em] text-zinc-900">
                                {activeDept.hodName} · {activeDept.name}
                              </span>
                            </div>
                            <span className="font-mono-tech text-[10.5px] font-bold tracking-[0.14em] text-zinc-600">
                              {activeDept.code} / {totalCountLabel}
                            </span>
                          </div>

                          <div
                            className="relative z-10 my-3 flex items-center justify-center"
                            style={{ height: `${config.card.partHeightPx}px` }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={activeDept.componentImage}
                              alt={activeDept.componentTitle}
                              draggable={false}
                              className="max-h-full max-w-[92%] object-contain select-none pointer-events-none"
                              style={{ transform: `scale(${config.card.partScale})` }}
                            />
                          </div>

                          <div className="relative z-10 space-y-2.5">
                            <div>
                              <h2 className="font-sans font-bold text-[1.22rem] leading-tight text-zinc-950">
                                {activeDept.componentTitle}
                              </h2>
                              <p className="text-[13px] leading-relaxed mt-1.5 text-zinc-700">
                                {activeDept.description}
                              </p>
                            </div>
                            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-black/10">
                              {activeDept.highlights.map((h) => (
                                <div key={h.label}>
                                  <div className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-zinc-500">
                                    {h.label}
                                  </div>
                                  <div className="font-sans font-semibold text-[12.5px] mt-0.5 text-zinc-950">
                                    {h.value}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </article>
                      </div>
                    </>
                  )}
                </div>

                {/* Bottom Floor Line */}
                <footer
                  className="shrink-0 pt-2 mt-1 flex items-center justify-between"
                  style={{ borderTop: "1px solid rgba(10,10,10,0.09)" }}
                >
                  <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-700">
                    {config.stage.footerOverviewLeft}
                  </span>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.15em] text-zinc-600">
                    {config.stage.footerOverviewRight}
                  </span>
                </footer>
              </div>

              {/* ── CANVA SELECTION BOX & 4 RESIZE HANDLES OVERLAY ── */}
              {selRect && !previewMode && selectedId && selectedId !== "stage" && (
                <div
                  className="pointer-events-none absolute z-50"
                  style={{
                    left: selRect.x,
                    top: selRect.y,
                    width: selRect.w,
                    height: selRect.h,
                    border: "2px solid #FF4F00",
                    boxShadow: "0 0 0 1px rgba(255,255,255,0.85)",
                  }}
                >
                  {/* Floating Canva Mini-Toolbar */}
                  <div
                    className="pointer-events-auto absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-full shadow-lg whitespace-nowrap"
                    style={{ background: "#0a0a0a", border: "1px solid rgba(255,255,255,0.18)" }}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <span className="text-[10.5px] font-bold text-white px-1.5">{selRect.label}</span>
                    <span className="font-mono-tech text-[9.5px] text-orange-400 pr-1">{selRect.scaleText}</span>
                    {(selectedId === "kart" || selectedId.startsWith("crew:")) && (
                      <>
                        <button
                          type="button"
                          onClick={() => nudgeLayerZ(selectedId, 1)}
                          title="Bring Forward (])"
                          className="p-1 rounded-full hover:bg-white/15 text-zinc-200 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => nudgeLayerZ(selectedId, -1)}
                          title="Send Backward ([)"
                          className="p-1 rounded-full hover:bg-white/15 text-zinc-200 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((d) => {
                              if (selectedId === "kart") {
                                if (isFocusMode) d.kart.focusFlipX = !d.kart.focusFlipX;
                                else d.kart.overviewFlipX = !d.kart.overviewFlipX;
                              } else {
                                const idx = d.crew.findIndex((c) => c.id === selectedId.slice(5));
                                if (idx >= 0) d.crew[idx].flipX = !d.crew[idx].flipX;
                              }
                              return d;
                            })
                          }
                          title="Flip Horizontal (H)"
                          className="p-1 rounded-full hover:bg-white/15 text-zinc-200 cursor-pointer"
                        >
                          <FlipHorizontal2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* 4 Corner Drag-to-Resize Handles */}
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => {
                    const posCls =
                      corner === "nw"
                        ? "-top-1.5 -left-1.5 cursor-nwse-resize"
                        : corner === "ne"
                        ? "-top-1.5 -right-1.5 cursor-nesw-resize"
                        : corner === "sw"
                        ? "-bottom-1.5 -left-1.5 cursor-nesw-resize"
                        : "-bottom-1.5 -right-1.5 cursor-nwse-resize";
                    return (
                      <div
                        key={corner}
                        onPointerDown={(e) => startResize(e, corner)}
                        className={`pointer-events-auto absolute w-3.5 h-3.5 rounded-full bg-white border-2 ${posCls}`}
                        style={{ borderColor: "#FF4F00", boxShadow: "0 1px 4px rgba(0,0,0,0.4)" }}
                        title="Drag corner to resize proportionally"
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Floating Bottom Status Pill */}
          <div
            className="fixed bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full font-mono-tech text-[10px] tracking-[0.08em] pointer-events-none"
            style={{
              background: "rgba(10,10,10,0.85)",
              border: "1px solid rgba(255,255,255,0.14)",
              color: "#d4d4d8",
            }}
          >
            {statusMessage} · Arrows Nudge · [ / ] Z-Order · H Flip · Ctrl+Z Undo · Ctrl+S Save
          </div>
        </main>

        {/* ── RIGHT CANVA INSPECTOR PANEL ── */}
        <aside
          className="shrink-0 w-[295px] border-l flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-5"
          style={{ background: "#111114", borderColor: "rgba(255,255,255,0.09)" }}
        >
          {/* Quick Department Picker inside Inspector */}
          {!selectedId && (
            <div className="rounded-xl p-3 bg-white/4 border border-white/8 space-y-2">
              <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-orange-400">
                Click any element on canvas
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Drag any person, the Rudra kart, the RPM dial, or the frosted card directly — or pull its corner handles to scale like Canva.
              </p>
            </div>
          )}

          {/* CREW INSPECTOR */}
          {selectedCrew && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-orange-400">
                  Team Cutout · {selectedCrew.id}
                </span>
                <button
                  type="button"
                  onClick={() => setLeftTab("assets")}
                  className="text-[11px] font-semibold text-zinc-300 hover:text-white underline cursor-pointer"
                >
                  Swap PNG
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Role Tag / Label</label>
                <input
                  type="text"
                  value={selectedCrew.roleTag}
                  onChange={(e) =>
                    commitChange((d) => {
                      const idx = d.crew.findIndex((c) => c.id === selectedCrew.id);
                      if (idx >= 0) d.crew[idx].roleTag = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    X Position ({round2(isFocusMode ? selectedCrew.focusLeftPct : selectedCrew.overviewLeftPct)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.5}
                    value={isFocusMode ? selectedCrew.focusLeftPct : selectedCrew.overviewLeftPct}
                    onChange={(e) =>
                      commitChange((d) => {
                        const idx = d.crew.findIndex((c) => c.id === selectedCrew.id);
                        if (idx >= 0) {
                          if (isFocusMode) d.crew[idx].focusLeftPct = Number(e.target.value);
                          else d.crew[idx].overviewLeftPct = Number(e.target.value);
                        }
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    Floor Y ({round2(isFocusMode ? selectedCrew.focusBottomPct : selectedCrew.overviewBottomPct)}%)
                  </label>
                  <input
                    type="range"
                    min={-15}
                    max={50}
                    step={0.5}
                    value={isFocusMode ? selectedCrew.focusBottomPct : selectedCrew.overviewBottomPct}
                    onChange={(e) =>
                      commitChange((d) => {
                        const idx = d.crew.findIndex((c) => c.id === selectedCrew.id);
                        if (idx >= 0) {
                          if (isFocusMode) d.crew[idx].focusBottomPct = Number(e.target.value);
                          else d.crew[idx].overviewBottomPct = Number(e.target.value);
                        }
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Height / Scale</span>
                  <span className="font-mono-tech text-white">
                    {(isFocusMode ? selectedCrew.focusScale : selectedCrew.baseScale).toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.6}
                  step={0.01}
                  value={isFocusMode ? selectedCrew.focusScale : selectedCrew.baseScale}
                  onChange={(e) =>
                    commitChange((d) => {
                      const idx = d.crew.findIndex((c) => c.id === selectedCrew.id);
                      if (idx >= 0) {
                        if (isFocusMode) d.crew[idx].focusScale = Number(e.target.value);
                        else d.crew[idx].baseScale = Number(e.target.value);
                      }
                      return d;
                    }, false)
                  }
                  className="w-full accent-[#FF4F00]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[10.5px] text-zinc-400 mb-1">
                    <span>Tilt</span>
                    <span>{selectedCrew.rotationDeg ?? 0}°</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={0.5}
                    value={selectedCrew.rotationDeg ?? 0}
                    onChange={(e) =>
                      commitChange((d) => {
                        const idx = d.crew.findIndex((c) => c.id === selectedCrew.id);
                        if (idx >= 0) d.crew[idx].rotationDeg = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px] text-zinc-400 mb-1">
                    <span>Layer (Z)</span>
                    <span>{selectedCrew.zIndex}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={selectedCrew.zIndex}
                    onChange={(e) =>
                      commitChange((d) => {
                        const idx = d.crew.findIndex((c) => c.id === selectedCrew.id);
                        if (idx >= 0) d.crew[idx].zIndex = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/10">
                <label className="block text-[11px] text-zinc-400 mb-1.5">Leads Department(s)</label>
                <div className="flex flex-wrap gap-1.5">
                  {config.departments.map((dept) => {
                    const active = dept.hodMemberId === selectedCrew.id;
                    return (
                      <button
                        key={dept.slug}
                        type="button"
                        onClick={() =>
                          commitChange((d) => {
                            const idx = d.departments.findIndex((x) => x.slug === dept.slug);
                            if (idx >= 0) d.departments[idx].hodMemberId = selectedCrew.id;
                            return d;
                          })
                        }
                        className="px-2 py-1 rounded text-[10.5px] font-medium cursor-pointer"
                        style={{
                          background: active ? "#FF4F00" : "rgba(255,255,255,0.07)",
                          color: active ? "#fff" : "#a1a1aa",
                        }}
                      >
                        {dept.dialLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* KART INSPECTOR */}
          {selectedId === "kart" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-orange-400">
                  Rudra #02 Kart
                </span>
                <button
                  type="button"
                  onClick={() => setLeftTab("assets")}
                  className="text-[11px] font-semibold text-zinc-300 hover:text-white underline cursor-pointer"
                >
                  Swap Image
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    X ({round2(isFocusMode ? config.kart.focusLeftPct : config.kart.overviewLeftPct)}%)
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    step={0.5}
                    value={isFocusMode ? config.kart.focusLeftPct : config.kart.overviewLeftPct}
                    onChange={(e) =>
                      commitChange((d) => {
                        if (isFocusMode) d.kart.focusLeftPct = Number(e.target.value);
                        else d.kart.overviewLeftPct = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    Floor Y ({round2(isFocusMode ? config.kart.focusBottomPct : config.kart.overviewBottomPct)}%)
                  </label>
                  <input
                    type="range"
                    min={-15}
                    max={50}
                    step={0.5}
                    value={isFocusMode ? config.kart.focusBottomPct : config.kart.overviewBottomPct}
                    onChange={(e) =>
                      commitChange((d) => {
                        if (isFocusMode) d.kart.focusBottomPct = Number(e.target.value);
                        else d.kart.overviewBottomPct = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Kart Scale</span>
                  <span className="font-mono-tech text-white">
                    {(isFocusMode ? config.kart.focusScale : config.kart.overviewScale).toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.0}
                  step={0.01}
                  value={isFocusMode ? config.kart.focusScale : config.kart.overviewScale}
                  onChange={(e) =>
                    commitChange((d) => {
                      if (isFocusMode) d.kart.focusScale = Number(e.target.value);
                      else d.kart.overviewScale = Number(e.target.value);
                      return d;
                    }, false)
                  }
                  className="w-full accent-[#FF4F00]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[10.5px] text-zinc-400 mb-1">
                    <span>Tilt</span>
                    <span>{isFocusMode ? config.kart.focusRotationDeg : config.kart.overviewRotationDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={0.5}
                    value={isFocusMode ? config.kart.focusRotationDeg : config.kart.overviewRotationDeg}
                    onChange={(e) =>
                      commitChange((d) => {
                        if (isFocusMode) d.kart.focusRotationDeg = Number(e.target.value);
                        else d.kart.overviewRotationDeg = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px] text-zinc-400 mb-1">
                    <span>Layer (Z)</span>
                    <span>{isFocusMode ? config.kart.focusZIndex : config.kart.overviewZIndex}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={isFocusMode ? config.kart.focusZIndex : config.kart.overviewZIndex}
                    onChange={(e) =>
                      commitChange((d) => {
                        if (isFocusMode) d.kart.focusZIndex = Number(e.target.value);
                        else d.kart.overviewZIndex = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* RPM DIAL INSPECTOR */}
          {selectedId === "dial" && (
            <div className="space-y-4">
              <div className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-orange-400">
                RPM Dial Geometry ({isFocusMode ? "State 2" : "State 1"})
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    Offset X ({isFocusMode ? config.dial.focusOffsetX : config.dial.overviewOffsetX}px)
                  </label>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={2}
                    value={isFocusMode ? config.dial.focusOffsetX : config.dial.overviewOffsetX}
                    onChange={(e) =>
                      commitChange((d) => {
                        if (isFocusMode) d.dial.focusOffsetX = Number(e.target.value);
                        else d.dial.overviewOffsetX = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    Offset Y ({isFocusMode ? config.dial.focusOffsetY : config.dial.overviewOffsetY}px)
                  </label>
                  <input
                    type="range"
                    min={-150}
                    max={150}
                    step={2}
                    value={isFocusMode ? config.dial.focusOffsetY : config.dial.overviewOffsetY}
                    onChange={(e) =>
                      commitChange((d) => {
                        if (isFocusMode) d.dial.focusOffsetY = Number(e.target.value);
                        else d.dial.overviewOffsetY = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Overall Dial Scale</span>
                  <span className="font-mono-tech text-white">
                    {(isFocusMode ? config.dial.focusScale : config.dial.overviewScale).toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.02}
                  value={isFocusMode ? config.dial.focusScale : config.dial.overviewScale}
                  onChange={(e) =>
                    commitChange((d) => {
                      if (isFocusMode) d.dial.focusScale = Number(e.target.value);
                      else d.dial.overviewScale = Number(e.target.value);
                      return d;
                    }, false)
                  }
                  className="w-full accent-[#FF4F00]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Outer Ring Radius</span>
                  <span className="font-mono-tech text-white">
                    {isFocusMode ? config.dial.focusOuterR : config.dial.overviewOuterR}px
                  </span>
                </div>
                <input
                  type="range"
                  min={55}
                  max={132}
                  step={1}
                  value={isFocusMode ? config.dial.focusOuterR : config.dial.overviewOuterR}
                  onChange={(e) =>
                    commitChange((d) => {
                      const val = Number(e.target.value);
                      if (isFocusMode) {
                        d.dial.focusOuterR = val;
                        d.dial.focusInnerR = Math.max(30, val - 14);
                      } else {
                        d.dial.overviewOuterR = val;
                        d.dial.overviewInnerR = Math.max(30, val - 17);
                      }
                      return d;
                    }, false)
                  }
                  className="w-full accent-[#FF4F00]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Inner Circle Radius</span>
                  <span className="font-mono-tech text-white">
                    {isFocusMode ? config.dial.focusHubR : config.dial.overviewHubR}px
                  </span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={56}
                  step={1}
                  value={isFocusMode ? config.dial.focusHubR : config.dial.overviewHubR}
                  onChange={(e) =>
                    commitChange((d) => {
                      if (isFocusMode) d.dial.focusHubR = Number(e.target.value);
                      else d.dial.overviewHubR = Number(e.target.value);
                      return d;
                    }, false)
                  }
                  className="w-full accent-[#FF4F00]"
                />
              </div>

              {!isFocusMode && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[10.5px] text-zinc-400 mb-1">
                      <span>Label Orbit X</span>
                      <span>{config.dial.overviewLabelRx}</span>
                    </div>
                    <input
                      type="range"
                      min={85}
                      max={165}
                      step={1}
                      value={config.dial.overviewLabelRx}
                      onChange={(e) =>
                        commitChange((d) => {
                          d.dial.overviewLabelRx = Number(e.target.value);
                          return d;
                        }, false)
                      }
                      className="w-full accent-[#FF4F00]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10.5px] text-zinc-400 mb-1">
                      <span>Label Orbit Y</span>
                      <span>{config.dial.overviewLabelRy}</span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={155}
                      step={1}
                      value={config.dial.overviewLabelRy}
                      onChange={(e) =>
                        commitChange((d) => {
                          d.dial.overviewLabelRy = Number(e.target.value);
                          return d;
                        }, false)
                      }
                      className="w-full accent-[#FF4F00]"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Label Font Size</span>
                  <span className="font-mono-tech text-white">
                    {isFocusMode ? config.dial.focusLabelPx : config.dial.overviewLabelPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={18}
                  step={0.5}
                  value={isFocusMode ? config.dial.focusLabelPx : config.dial.overviewLabelPx}
                  onChange={(e) =>
                    commitChange((d) => {
                      if (isFocusMode) d.dial.focusLabelPx = Number(e.target.value);
                      else d.dial.overviewLabelPx = Number(e.target.value);
                      return d;
                    }, false)
                  }
                  className="w-full accent-[#FF4F00]"
                />
              </div>
            </div>
          )}

          {/* CARD & DEPARTMENT CONTENT INSPECTOR */}
          {(selectedId === "card" || (isFocusMode && activeDept)) && activeDept && (
            <div className="space-y-4 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-orange-400">
                  Dept Card · {activeDept.name}
                </span>
                <button
                  type="button"
                  onClick={() => setLeftTab("assets")}
                  className="text-[11px] font-semibold text-zinc-300 hover:text-white underline cursor-pointer"
                >
                  Swap Part
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    Card Scale ({config.card.scale.toFixed(2)}×)
                  </label>
                  <input
                    type="range"
                    min={0.75}
                    max={1.3}
                    step={0.02}
                    value={config.card.scale}
                    onChange={(e) =>
                      commitChange((d) => {
                        d.card.scale = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">
                    Part Zoom ({config.card.partScale.toFixed(2)}×)
                  </label>
                  <input
                    type="range"
                    min={0.65}
                    max={1.6}
                    step={0.02}
                    value={config.card.partScale}
                    onChange={(e) =>
                      commitChange((d) => {
                        d.card.partScale = Number(e.target.value);
                        return d;
                      }, false)
                    }
                    className="w-full accent-[#FF4F00]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">HOD Display Name</label>
                <input
                  type="text"
                  value={activeDept.hodName}
                  onChange={(e) =>
                    commitChange((d) => {
                      const idx = d.departments.findIndex((x) => x.slug === activeDept.slug);
                      if (idx >= 0) d.departments[idx].hodName = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Component Title</label>
                <input
                  type="text"
                  value={activeDept.componentTitle}
                  onChange={(e) =>
                    commitChange((d) => {
                      const idx = d.departments.findIndex((x) => x.slug === activeDept.slug);
                      if (idx >= 0) d.departments[idx].componentTitle = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={activeDept.description}
                  onChange={(e) =>
                    commitChange((d) => {
                      const idx = d.departments.findIndex((x) => x.slug === activeDept.slug);
                      if (idx >= 0) d.departments[idx].description = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white resize-none"
                />
              </div>
            </div>
          )}

          {/* PAGE TITLES INSPECTOR */}
          {selectedId === "stage" && (
            <div className="space-y-3">
              <div className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-orange-400">
                Stage Header &amp; Footer Copy
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Main Heading</label>
                <input
                  type="text"
                  value={config.stage.headerTitle}
                  onChange={(e) =>
                    commitChange((d) => {
                      d.stage.headerTitle = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Eyebrow Subtitle</label>
                <input
                  type="text"
                  value={config.stage.headerSubtitle}
                  onChange={(e) =>
                    commitChange((d) => {
                      d.stage.headerSubtitle = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Footer Left Label</label>
                <input
                  type="text"
                  value={config.stage.footerOverviewLeft}
                  onChange={(e) =>
                    commitChange((d) => {
                      d.stage.footerOverviewLeft = e.target.value;
                      return d;
                    }, false)
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
