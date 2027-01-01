"use client";

import { useEffect, useState } from "react";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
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
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <PublicNavbar />
      <FloatingSideMenu />

      <main className="flex-1">
        {/* Light cyclorama hero */}
        <section
          className="relative overflow-hidden py-14 md:py-16 px-4 md:pl-22 md:pr-10"
          style={{
            background:
              "radial-gradient(ellipse 78% 72% at 60% 42%, #ffffff 0%, #f5f3ed 58%, #eae7de 100%)",
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div className="vd-container flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="vd-wordmark-thin text-[0.7rem] tracking-[0.2em]">VAYU —</span>
                <span className="vd-eyebrow">Paddock &amp; Track Days</span>
              </div>
              <h1
                className="vd-heading"
                style={{ fontSize: "clamp(2.4rem, 4.6vw, 3.8rem)" }}
              >
                Media <span style={{ color: "var(--orange)" }}>Gallery</span>
              </h1>
            </div>
            <p className="text-sm max-w-md leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              Behind the build: fabrication sessions, paddock prep, dyno tests, and track-day runs from Team VayuDrifters at VIT Bhopal.
            </p>
          </div>
        </section>

        {/* Light studio bento gallery */}
        <section className="py-14 md:py-16 px-4 md:pl-22 md:pr-10">
          <div className="vd-container">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {brochure.mediaPage.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className="vd-glow-card overflow-hidden group relative text-left cursor-pointer"
                >
                  <div className="aspect-[4/3] overflow-hidden relative" style={{ background: "var(--bg-deep)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaImage(item.url)}
                      alt={item.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div
                      className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      style={{ background: "linear-gradient(to top, rgba(10,10,10,0.45), transparent 55%)" }}
                    />
                    <span
                      className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center opacity-85 group-hover:opacity-100 transition-all group-hover:scale-105"
                      style={{
                        background: "rgba(255,255,255,0.92)",
                        color: "var(--orange)",
                        boxShadow: "0 2px 10px rgba(10,10,10,0.16)",
                      }}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                    <div>
                      <div
                        className="font-mono-tech text-[0.58rem] uppercase tracking-[0.16em]"
                        style={{ color: "var(--orange)" }}
                      >
                        Archive · {String(item.id).padStart(2, "0")}
                      </div>
                      <h2
                        className="font-display font-black text-base uppercase mt-0.5"
                        style={{ color: "var(--ink)" }}
                      >
                        {item.caption}
                      </h2>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Lightbox */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(10,10,10,0.78)", backdropFilter: "blur(10px)" }}
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-4xl w-full vd-card overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-5 py-3.5 flex items-center justify-between gap-4"
              style={{ borderBottom: "1px solid var(--line)" }}
            >
              <div>
                <div className="vd-eyebrow text-[0.55rem]">Archive · {String(selected.id).padStart(2, "0")}</div>
                <div className="font-display font-black text-base uppercase" style={{ color: "var(--ink)" }}>
                  {selected.caption}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                style={{
                  background: "var(--bg-tint)",
                  border: "1px solid var(--line-strong)",
                  color: "var(--ink)",
                }}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center" style={{ background: "#0e0e11" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveMediaImage(selected.url)}
                alt={selected.caption}
                className="w-full max-h-[72vh] object-contain"
              />
            </div>
            <div
              className="px-5 py-2.5 flex justify-between items-center font-mono-tech text-[0.62rem] uppercase tracking-[0.14em]"
              style={{ borderTop: "1px solid var(--line)", color: "var(--ink-muted)" }}
            >
              <span>Team VayuDrifters · VIT Bhopal</span>
              <span style={{ color: "var(--orange)" }}>ESC to close</span>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}
