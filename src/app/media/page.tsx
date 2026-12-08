"use client";

import { useEffect, useState } from "react";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import brochure from "@/data/brochure_data.json";
import { resolveMediaImage } from "@/lib/brochureAssets";
import { Maximize2, X } from "lucide-react";

type MediaItem = {
  id: number;
  url: string;
  caption: string;
  size: string;
};

export default function MediaPage() {
  const [selected, setSelected] = useState<MediaItem | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* Page hero */}
        <div className="relative overflow-hidden vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,79,0,0.15)" }}>
          <div className="vd-speed-lines absolute inset-0 opacity-40 pointer-events-none" />
          <div className="vd-container py-14">
            <div className="vd-eyebrow mb-3">Paddock &amp; Track Days</div>
            <h1 className="vd-heading text-5xl sm:text-6xl">
              Media <span style={{ color: "#FF4F00" }}>Gallery</span>
            </h1>
          </div>
        </div>

        <div className="vd-container py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {brochure.mediaPage.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className={`vd-glow-card overflow-hidden group relative text-left ${
                  item.size === "large" ? "sm:col-span-2 lg:col-span-1 aspect-[4/3]" : "aspect-[4/3]"
                }`}
              >
                <img
                  src={resolveMediaImage(item.url)}
                  alt={item.caption}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 flex items-end justify-between p-4"
                  style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85), transparent)" }}>
                  <span className="font-mono-tech text-xs uppercase tracking-wider text-white">
                    {item.caption}
                  </span>
                  <Maximize2 className="w-4 h-4" style={{ color: "#FF4F00" }} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Lightbox */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.92)", backdropFilter: "blur(12px)" }}
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-4xl w-full vd-card"
            style={{ background: "#080808" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Orange stripe */}
            <div className="h-[2px]" style={{ background: "linear-gradient(90deg,#FF4F00,rgba(255,79,0,0.3),transparent)" }} />
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute -top-3 -right-3 w-8 h-8 flex items-center justify-center hover:opacity-90 transition-opacity"
              style={{ background: "#FF4F00" }}
              aria-label="Close"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            <img
              src={resolveMediaImage(selected.url)}
              alt={selected.caption}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="px-4 py-3 flex justify-between items-center font-mono-tech text-xs uppercase"
              style={{ borderTop: "1px solid var(--border-dim)", color: "rgba(255,255,255,0.75)" }}>
              <span>{selected.caption}</span>
              <span style={{ color: "#FF4F00" }}>ESC to close</span>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}
