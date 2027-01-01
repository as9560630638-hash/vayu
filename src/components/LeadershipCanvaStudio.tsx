"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignHorizontalSpaceAround,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal,
  Grid3X3,
  Layers,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  LEADERSHIP_CREW_ASSETS,
  type LeaderLineupItem,
  type LeadershipLineupConfig,
} from "@/lib/leadershipStudioTypes";

function cloneConfig(cfg: LeadershipLineupConfig): LeadershipLineupConfig {
  return JSON.parse(JSON.stringify(cfg)) as LeadershipLineupConfig;
}

type DragMode = "move" | "resize" | null;

type DragState = {
  id: string;
  mode: DragMode;
  startX: number;
  startY: number;
  origLeftPct: number;
  origYPx: number;
  origHeightPct: number;
  stageW: number;
  stageH: number;
};

export default function LeadershipCanvaStudio({
  initialConfig,
}: {
  initialConfig: LeadershipLineupConfig;
}) {
  const [config, setConfig] = useState<LeadershipLineupConfig>(() => cloneConfig(initialConfig));
  const [history, setHistory] = useState<LeadershipLineupConfig[]>([]);
  const [future, setFuture] = useState<LeadershipLineupConfig[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialConfig.leaders[0]?.id ?? null
  );
  const [previewHover, setPreviewHover] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const preDragSnapshotRef = useRef<LeadershipLineupConfig | null>(null);

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => {
      setStatusMsg((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const commitChange = useCallback((updater: (draft: LeadershipLineupConfig) => void) => {
    setConfig((prev) => {
      setHistory((h) => [...h.slice(-39), cloneConfig(prev)]);
      setFuture([]);
      const next = cloneConfig(prev);
      updater(next);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setConfig((cur) => {
        setFuture((f) => [cloneConfig(cur), ...f.slice(0, 39)]);
        return previous;
      });
      return h.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setConfig((cur) => {
        setHistory((h) => [...h.slice(-39), cloneConfig(cur)]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  const selectedLeader =
    config.leaders.find((l) => l.id === selectedId) ?? null;

  const updateSelected = useCallback(
    (patch: Partial<LeaderLineupItem>) => {
      if (!selectedId) return;
      commitChange((draft) => {
        const idx = draft.leaders.findIndex((l) => l.id === selectedId);
        if (idx >= 0) draft.leaders[idx] = { ...draft.leaders[idx], ...patch };
      });
    },
    [selectedId, commitChange]
  );

  // Pointer drag / resize directly on the WYSIWYG canvas
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      setConfig((prev) => {
        const next = cloneConfig(prev);
        const target = next.leaders.find((l) => l.id === drag.id);
        if (!target) return prev;
        if (drag.mode === "move") {
          const newLeft = drag.origLeftPct + (dx / Math.max(1, drag.stageW)) * 100;
          const newY = drag.origYPx - dy;
          target.leftPct = Math.round(Math.max(2, Math.min(98, newLeft)) * 10) / 10;
          target.yPx = Math.round(Math.max(-80, Math.min(180, newY)));
        } else if (drag.mode === "resize") {
          const deltaPct = (-dy / Math.max(1, drag.stageH)) * 100;
          target.heightPct = Math.round(Math.max(30, Math.min(115, drag.origHeightPct + deltaPct)) * 10) / 10;
        }
        return next;
      });
    };

    const onUp = () => {
      if (dragRef.current && preDragSnapshotRef.current) {
        const snap = preDragSnapshotRef.current;
        setHistory((h) => [...h.slice(-39), snap]);
        setFuture([]);
      }
      dragRef.current = null;
      preDragSnapshotRef.current = null;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  // Keyboard shortcuts: arrows to nudge, Ctrl+Z / Ctrl+Y
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (!selectedId) return;
      const stepX = e.shiftKey ? 2 : 0.4;
      const stepY = e.shiftKey ? 8 : 1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        commitChange((d) => {
          const t = d.leaders.find((l) => l.id === selectedId);
          if (t) t.leftPct = Math.max(2, Number((t.leftPct - stepX).toFixed(2)));
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        commitChange((d) => {
          const t = d.leaders.find((l) => l.id === selectedId);
          if (t) t.leftPct = Math.min(98, Number((t.leftPct + stepX).toFixed(2)));
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        commitChange((d) => {
          const t = d.leaders.find((l) => l.id === selectedId);
          if (t) t.yPx = Math.min(180, Math.round(t.yPx + stepY));
        });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        commitChange((d) => {
          const t = d.leaders.find((l) => l.id === selectedId);
          if (t) t.yPx = Math.max(-80, Math.round(t.yPx - stepY));
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, commitChange, handleUndo, handleRedo]);

  const beginDrag = (e: React.PointerEvent, leader: LeaderLineupItem, mode: DragMode) => {
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSelectedId(leader.id);
    preDragSnapshotRef.current = cloneConfig(config);
    dragRef.current = {
      id: leader.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origLeftPct: leader.leftPct,
      origYPx: leader.yPx,
      origHeightPct: leader.heightPct,
      stageW: rect.width,
      stageH: rect.height,
    };
  };

  const handleEvenSpace = () => {
    commitChange((draft) => {
      const visible = draft.leaders.filter((l) => l.visible !== false);
      const count = visible.length;
      if (count <= 1) return;
      const start = 11;
      const end = 89;
      const step = (end - start) / (count - 1);
      visible.forEach((l, i) => {
        l.leftPct = Math.round((start + i * step) * 10) / 10;
      });
    });
    flash("Evenly spaced visible leaders");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/dev/leadership-layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || "Save failed");
      flash("Saved to leadershipLineupLayout.json — live on / and /team");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(config, null, 2));
    setCopied(true);
    flash("Copied JSON to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leadershipLineupLayout.json";
    a.click();
    URL.revokeObjectURL(url);
    flash("Downloaded leadershipLineupLayout.json");
  };

  const handleMoveOrder = (dir: -1 | 1) => {
    if (!selectedId) return;
    commitChange((draft) => {
      const idx = draft.leaders.findIndex((l) => l.id === selectedId);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= draft.leaders.length) return;
      const [moved] = draft.leaders.splice(idx, 1);
      draft.leaders.splice(nextIdx, 0, moved);
    });
  };

  const handleAddLeader = () => {
    const id = `leader_${Date.now()}`;
    const newItem: LeaderLineupItem = {
      id,
      code: String(config.leaders.length + 1).padStart(2, "0"),
      badgeText: "ACTIVE · NEW",
      name: "New Team Lead",
      roleLine: "DIVISION HOD",
      summary: "Edit this bio in the right inspector.",
      href: "/departments",
      ctaLabel: "VIEW DIVISION",
      isExternal: false,
      image: LEADERSHIP_CREW_ASSETS[0],
      leftPct: 50,
      heightPct: 78,
      yPx: 0,
      zOrder: 18,
      flipX: false,
      rotationDeg: 0,
      visible: true,
    };
    commitChange((draft) => {
      draft.leaders.push(newItem);
    });
    setSelectedId(id);
    flash("Added new cutout layer");
  };

  const handleRemoveSelected = () => {
    if (!selectedId) return;
    commitChange((draft) => {
      draft.leaders = draft.leaders.filter((l) => l.id !== selectedId);
    });
    setSelectedId(null);
    flash("Removed layer");
  };

  const handleLocalUpload = (file: File | undefined) => {
    if (!file || !selectedId) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSelected({ image: reader.result });
        flash("Loaded local PNG preview (remember to save file into public/departments/crew/)");
      }
    };
    reader.readAsDataURL(file);
  };

  const visibleLeaders = config.leaders.filter((l) => l.visible !== false);
  const advisorCount = visibleLeaders.filter((m) =>
    m.roleLine.toUpperCase().includes("FACULTY")
  ).length;
  const teamLeadCount = Math.max(0, visibleLeaders.length - advisorCount);

  return (
    <div className="min-h-screen flex flex-col bg-[#f1efe9] text-[#0a0a0a]">
      {/* ── TOP STUDIO TOOLBAR ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-black/10 bg-white/95 backdrop-blur px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="px-2.5 py-1 rounded-full bg-[#FF4F00] text-white font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
            Local Dev Only
          </div>
          <div>
            <div className="font-display font-black text-sm uppercase tracking-tight">
              Leadership Lineup Studio
            </div>
            <div className="font-mono text-[10px] text-black/50 uppercase tracking-[0.12em]">
              Drag people · drag top orange handle to resize · Arrow keys nudge
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 bg-white text-xs font-medium disabled:opacity-35 hover:bg-black/5"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            onClick={handleRedo}
            disabled={future.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 bg-white text-xs font-medium disabled:opacity-35 hover:bg-black/5"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" /> Redo
          </button>
          <button
            onClick={() => setShowGuides((g) => !g)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              showGuides
                ? "border-[#FF4F00] bg-[#FF4F00]/10 text-[#c93e00]"
                : "border-black/12 bg-white hover:bg-black/5"
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" /> Guides
          </button>
          <button
            onClick={() => setPreviewHover((p) => !p)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              previewHover
                ? "border-[#FF4F00] bg-[#FF4F00] text-white"
                : "border-black/12 bg-white hover:bg-black/5"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Silhouette Preview
          </button>
          <button
            onClick={handleEvenSpace}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 bg-white text-xs font-medium hover:bg-black/5"
          >
            <AlignHorizontalSpaceAround className="w-3.5 h-3.5" /> Auto-Space
          </button>
          <button
            onClick={() => {
              commitChange(() => undefined);
              setConfig(cloneConfig(initialConfig));
              flash("Reset to loaded file state");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 bg-white text-xs font-medium hover:bg-black/5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 bg-white text-xs font-medium hover:bg-black/5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            Copy JSON
          </button>
          <button
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 bg-white text-xs font-medium hover:bg-black/5"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF4F00] text-white text-xs font-bold hover:bg-[#e24500] disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving…" : "Save to Site"}
          </button>
          <Link
            href="/team"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/15 bg-black text-white text-xs font-medium hover:bg-black/80"
          >
            Live /team
          </Link>
        </div>
      </header>

      {statusMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-full bg-[#0a0a0a] text-white font-mono text-[11px] shadow-xl">
          {statusMsg}
        </div>
      )}

      {/* ── MAIN WORKSPACE: LAYERS | LIVE STAGE | INSPECTOR ─────────────── */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[210px_1fr_270px] min-h-0">
        {/* LEFT: LAYERS LIST */}
        <aside className="border-r border-black/10 bg-white p-3 flex flex-col gap-2 overflow-y-auto">
          <div className="flex items-center justify-between px-1 pb-2 border-b border-black/10">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
              <Layers className="w-3.5 h-3.5 text-[#FF4F00]" /> Layers ({config.leaders.length})
            </div>
            <button
              onClick={handleAddLeader}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/5 hover:bg-[#FF4F00] hover:text-white text-[10px] font-bold uppercase"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>

          <div className="space-y-1.5">
            {config.leaders.map((leader) => {
              const active = leader.id === selectedId;
              return (
                <div
                  key={leader.id}
                  onClick={() => setSelectedId(leader.id)}
                  className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-all ${
                    active
                      ? "border-[#FF4F00] bg-[#FF4F00]/8"
                      : "border-black/8 bg-[#faf9f5] hover:border-black/25"
                  }`}
                >
                  <div className="w-9 h-10 rounded-lg bg-[#efede6] overflow-hidden flex items-end justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={leader.image}
                      alt={leader.name}
                      className="h-full w-auto object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{leader.name}</div>
                    <div className="font-mono text-[9.5px] text-black/55 truncate">
                      x:{leader.leftPct}% · h:{leader.heightPct}% · z:{leader.zOrder}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      commitChange((d) => {
                        const t = d.leaders.find((x) => x.id === leader.id);
                        if (t) t.visible = t.visible === false;
                      });
                    }}
                    className="p-1 rounded hover:bg-black/10 text-black/60"
                    title={leader.visible === false ? "Show layer" : "Hide layer"}
                  >
                    {leader.visible === false ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER: LIVE WYSIWYG STAGE */}
        <main className="p-4 sm:p-6 flex items-center justify-center overflow-auto">
          <div
            className="w-full max-w-[1180px] rounded-2xl border border-black/12 shadow-lg overflow-hidden"
            style={{ background: "#f4f2ec" }}
            onClick={() => setSelectedId(null)}
          >
            <div className="grid grid-cols-1 lg:grid-cols-[34%_66%] items-end px-6 pt-8 pb-0">
              {/* Left live dossier preview */}
              <div className="flex flex-col justify-between pb-10 min-h-[420px] pr-4">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF4F00]">
                    {config.eyebrow}
                  </div>
                  <h2 className="font-display font-black uppercase text-3xl mt-2">
                    {config.heading}
                  </h2>
                </div>

                <div className="pt-6 mt-8 border-t border-black/10">
                  {previewHover && selectedLeader ? (
                    <>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF4F00] text-white font-mono text-[9.5px] font-bold uppercase tracking-[0.16em]">
                        {selectedLeader.badgeText}
                      </div>
                      <h3 className="font-display font-black uppercase text-2xl mt-3">
                        {selectedLeader.name}
                      </h3>
                      <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.13em] text-[#FF4F00] mt-1">
                        {selectedLeader.roleLine}
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#3f3f46] mt-3 max-w-xs">
                        {selectedLeader.summary}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/6 text-[#3f3f46] font-mono text-[9.5px] font-bold uppercase tracking-[0.16em]">
                        {String(visibleLeaders.length).padStart(2, "0")} LEADERS
                      </div>
                      <h3 className="font-display font-black uppercase text-2xl mt-3">
                        {config.defaultTitle}
                      </h3>
                      <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.13em] text-[#FF4F00] mt-1">
                        {String(advisorCount).padStart(2, "0")} ADVISOR ·{" "}
                        {String(teamLeadCount).padStart(2, "0")} TEAM LEADS
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#52525b] mt-3 max-w-xs">
                        {config.defaultSummary}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Right draggable Canva stage */}
              <div
                ref={stageRef}
                className="relative w-full h-[490px] overflow-hidden select-none"
                style={{
                  backgroundImage: showGuides
                    ? "linear-gradient(to right, rgba(255,79,0,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,10,10,0.06) 1px, transparent 1px)"
                    : undefined,
                  backgroundSize: showGuides ? "10% 10%" : undefined,
                }}
              >
                {showGuides && (
                  <>
                    <div
                      aria-hidden
                      className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px border-l border-dashed border-[#FF4F00]/45"
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute left-0 right-0 bottom-0 h-px bg-[#FF4F00]/55"
                    />
                  </>
                )}

                {visibleLeaders.map((leader) => {
                  const isSel = leader.id === selectedId;
                  const isSil = previewHover && selectedId !== null && !isSel;
                  const flip = leader.flipX ? -1 : 1;
                  const rot = leader.rotationDeg ?? 0;

                  return (
                    <div
                      key={leader.id}
                      onPointerDown={(e) => beginDrag(e, leader, "move")}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute flex items-end justify-center w-max cursor-grab active:cursor-grabbing"
                      style={{
                        left: `${leader.leftPct}%`,
                        bottom: `${leader.yPx}px`,
                        height: `${leader.heightPct}%`,
                        width: "max-content",
                        zIndex: isSel ? 60 : leader.zOrder,
                        transform:
                          previewHover && isSel
                            ? `translate3d(-50%, -18px, 0) rotate(${rot}deg) scale(${(1.045 * flip).toFixed(3)}, 1.045)`
                            : `translate3d(-50%, 0px, 0) rotate(${rot}deg) scale(${flip}, 1)`,
                        transformOrigin: "bottom center",
                        outline: isSel && showGuides ? "2px solid #FF4F00" : undefined,
                        outlineOffset: isSel && showGuides ? "3px" : undefined,
                        filter: isSil
                          ? "drop-shadow(-1px 0 3px rgba(145,18,0,0.22))"
                          : "drop-shadow(0 8px 14px rgba(10,10,10,0.1))",
                      }}
                    >
                      {/* Top resize handle (Canva-style) */}
                      {isSel && (
                        <button
                          type="button"
                          onPointerDown={(e) => beginDrag(e, leader, "resize")}
                          title="Drag vertically to resize height"
                          className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FF4F00] border-2 border-white shadow cursor-ns-resize z-50"
                        />
                      )}

                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leader.image}
                        alt={leader.name}
                        draggable={false}
                        className="h-full w-auto max-w-none object-contain object-bottom block pointer-events-none"
                        style={{ opacity: isSil ? 0 : 1 }}
                      />

                      {isSil && (
                        <div
                          aria-hidden
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background:
                              "linear-gradient(180deg, #FF5100 0%, #EA3308 56%, #D62222 100%)",
                            maskImage: `url("${leader.image}")`,
                            WebkitMaskImage: `url("${leader.image}")`,
                            maskSize: "contain",
                            WebkitMaskSize: "contain",
                            maskRepeat: "no-repeat",
                            WebkitMaskRepeat: "no-repeat",
                            maskPosition: "bottom center",
                            WebkitMaskPosition: "bottom center",
                          }}
                        />
                      )}

                      {isSel && showGuides && (
                        <div
                          className={`pointer-events-none absolute -top-9 whitespace-nowrap px-2 py-0.5 rounded bg-[#0a0a0a] text-white font-mono text-[9.5px] font-bold ${
                            leader.leftPct < 22
                              ? "left-0"
                              : leader.leftPct > 78
                              ? "right-0"
                              : "left-1/2 -translate-x-1/2"
                          }`}
                        >
                          {leader.name.split(" ")[0]} · x:{leader.leftPct}% h:{leader.heightPct}% y:{leader.yPx}px
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT: INSPECTOR PANEL */}
        <aside className="border-l border-black/10 bg-white p-4 overflow-y-auto space-y-4">
          {selectedLeader ? (
            <>
              <div className="flex items-center justify-between border-b border-black/10 pb-2.5">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF4F00]">
                    Selected Layer
                  </div>
                  <div className="font-bold text-sm">{selectedLeader.name}</div>
                </div>
                <button
                  onClick={handleRemoveSelected}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                  title="Remove leader from lineup"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Transform quick actions */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  onClick={() => handleMoveOrder(-1)}
                  className="p-2 rounded-lg border border-black/12 text-[10px] font-mono flex flex-col items-center gap-0.5 hover:bg-black/5"
                  title="Move earlier left-to-right"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Order
                </button>
                <button
                  onClick={() => handleMoveOrder(1)}
                  className="p-2 rounded-lg border border-black/12 text-[10px] font-mono flex flex-col items-center gap-0.5 hover:bg-black/5"
                  title="Move later left-to-right"
                >
                  <ArrowRight className="w-3.5 h-3.5" /> Order
                </button>
                <button
                  onClick={() => updateSelected({ zOrder: selectedLeader.zOrder + 1 })}
                  className="p-2 rounded-lg border border-black/12 text-[10px] font-mono flex flex-col items-center gap-0.5 hover:bg-black/5"
                  title="Bring Forward"
                >
                  <ArrowUp className="w-3.5 h-3.5" /> Front
                </button>
                <button
                  onClick={() => updateSelected({ zOrder: Math.max(1, selectedLeader.zOrder - 1) })}
                  className="p-2 rounded-lg border border-black/12 text-[10px] font-mono flex flex-col items-center gap-0.5 hover:bg-black/5"
                  title="Send Backward"
                >
                  <ArrowDown className="w-3.5 h-3.5" /> Back
                </button>
              </div>

              {/* Sliders */}
              <div className="space-y-3">
                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] uppercase text-black/65 mb-1">
                    <span>Horizontal Position (X%)</span>
                    <span>{selectedLeader.leftPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={98}
                    step={0.1}
                    value={selectedLeader.leftPct}
                    onChange={(e) => updateSelected({ leftPct: Number(e.target.value) })}
                    className="w-full accent-[#FF4F00]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] uppercase text-black/65 mb-1">
                    <span>Height Scale (%)</span>
                    <span>{selectedLeader.heightPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={115}
                    step={0.5}
                    value={selectedLeader.heightPct}
                    onChange={(e) => updateSelected({ heightPct: Number(e.target.value) })}
                    className="w-full accent-[#FF4F00]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] uppercase text-black/65 mb-1">
                    <span>Vertical Offset (bottom px)</span>
                    <span>{selectedLeader.yPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={180}
                    step={1}
                    value={selectedLeader.yPx}
                    onChange={(e) => updateSelected({ yPx: Number(e.target.value) })}
                    className="w-full accent-[#FF4F00]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between font-mono text-[10px] uppercase text-black/65 mb-1">
                    <span>Rotation (°)</span>
                    <span>{selectedLeader.rotationDeg ?? 0}°</span>
                  </div>
                  <input
                    type="range"
                    min={-25}
                    max={25}
                    step={0.5}
                    value={selectedLeader.rotationDeg ?? 0}
                    onChange={(e) => updateSelected({ rotationDeg: Number(e.target.value) })}
                    className="w-full accent-[#FF4F00]"
                  />
                </label>

                <div className="flex gap-2">
                  <button
                    onClick={() => updateSelected({ flipX: !selectedLeader.flipX })}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-medium ${
                      selectedLeader.flipX
                        ? "border-[#FF4F00] bg-[#FF4F00]/10 text-[#c93e00]"
                        : "border-black/12 hover:bg-black/5"
                    }`}
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" /> Flip X
                  </button>
                  <button
                    onClick={() => updateSelected({ visible: selectedLeader.visible === false })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-black/12 text-xs font-medium hover:bg-black/5"
                  >
                    {selectedLeader.visible === false ? (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Show
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Hide
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Image Picker */}
              <div className="space-y-2 border-t border-black/10 pt-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-black/60">
                  Cutout Image
                </div>
                <select
                  value={
                    LEADERSHIP_CREW_ASSETS.includes(selectedLeader.image)
                      ? selectedLeader.image
                      : ""
                  }
                  onChange={(e) => {
                    if (e.target.value) updateSelected({ image: e.target.value });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15 text-xs bg-white"
                >
                  <option value="">Select crew cutout…</option>
                  {LEADERSHIP_CREW_ASSETS.map((a) => (
                    <option key={a} value={a}>
                      {a.split("/").pop()}
                    </option>
                  ))}
                </select>
                <label className="block w-full text-center py-1.5 rounded-lg border border-dashed border-black/25 text-xs cursor-pointer hover:bg-black/5">
                  Upload PNG Preview
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleLocalUpload(e.target.files?.[0])}
                  />
                </label>
              </div>

              {/* Copy / Bio metadata */}
              <div className="space-y-2.5 border-t border-black/10 pt-3 text-xs">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-black/60">
                  Dossier Card Text
                </div>
                <input
                  value={selectedLeader.name}
                  onChange={(e) => updateSelected({ name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15"
                />
                <input
                  value={selectedLeader.badgeText}
                  onChange={(e) => updateSelected({ badgeText: e.target.value })}
                  placeholder="Badge (e.g. ACTIVE · 01)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15"
                />
                <input
                  value={selectedLeader.roleLine}
                  onChange={(e) => updateSelected({ roleLine: e.target.value })}
                  placeholder="Role Line"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15"
                />
                <textarea
                  rows={3}
                  value={selectedLeader.summary}
                  onChange={(e) => updateSelected({ summary: e.target.value })}
                  placeholder="Short bio"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15 resize-none"
                />
                <input
                  value={selectedLeader.href}
                  onChange={(e) => updateSelected({ href: e.target.value })}
                  placeholder="Link URL"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15"
                />
                <input
                  value={selectedLeader.ctaLabel}
                  onChange={(e) => updateSelected({ ctaLabel: e.target.value })}
                  placeholder="CTA Label"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-black/15"
                />
              </div>
            </>
          ) : (
            <div className="text-xs text-black/60 space-y-2 py-8 text-center">
              <div className="font-bold text-sm text-black">Click any leader on the stage</div>
              <p>
                Drag left/right or up/down to reposition, drag the orange top dot to resize height, or edit bio text here.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
