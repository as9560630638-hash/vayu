import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import FbxViewer from "@/components/FbxViewer";
import SpecsShowcaseClient from "@/components/SpecsShowcaseClient";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, Box, Cpu, Disc, Download, Flame, Lock, Wrench, Zap } from "lucide-react";

const CAD_ASSETS = [
  { name: "Full Kart Assembly",          file: brochure.home.kart3d.fbxModel, size: "56.6 MB" },
  { name: "IKR 2025 Tubular Chassis",    file: brochure.specsPage.chassisFbx,     size: "1.6 MB"  },
  { name: "Hero Xtreme 160R Powertrain", file: brochure.specsPage.engineFbx,      size: "3.7 MB"  },
  { name: "SS304 Custom Rotor Plate",    file: brochure.specsPage.rotorFbx,       size: "264 KB"  },
];

const QUICK_HIGHLIGHTS = [
  { label: "Rear Brakes",  value: "Hydraulic Disc — 180 mm" },
  { label: "Frame",        value: "Chromoly Steel Tubular" },
  { label: "Engine Model", value: "Hero Xtreme 160R 4V" },
];

export default function SpecsPage() {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <PublicNavbar />
      <FloatingSideMenu />

      <main className="flex-1">
        {/* ── BAND 1: LIGHT STUDIO CYCLORAMA HERO + PRIMARY SPEC STRIP ── */}
        <section
          className="relative overflow-hidden py-14 md:py-16 px-4 md:pl-22 md:pr-10"
          style={{
            background:
              "radial-gradient(ellipse 78% 72% at 62% 42%, #ffffff 0%, #f5f3ed 58%, #eae7de 100%)",
            borderBottom: "1px solid var(--line)",
          }}
        >
          {/* Subtle warm orange rim glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle 420px at 78% 48%, rgba(255,79,0,0.065) 0%, transparent 72%)",
            }}
          />

          <div className="vd-container relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center mb-12">
              <div className="lg:col-span-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="vd-wordmark-thin text-[0.7rem] tracking-[0.2em]">VAYU —</span>
                  <span className="vd-eyebrow">01 · Rudra #02 Architecture</span>
                </div>

                <h1 className="vd-heading text-[clamp(2.5rem,5vw,4.3rem)] mb-4">
                  Kart{" "}
                  <span style={{ color: "var(--orange)" }}>Specifications</span>
                </h1>

                <p
                  className="text-sm md:text-base leading-relaxed max-w-xl mb-7"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Complete engineering telemetry for our IKR combustion competition kart — pairing a rigid 4130 Chromoly spaceframe and 180 mm custom hydraulic braking with a high-revving 4-stroke powertrain.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <a href="#cad-bay" className="vd-btn vd-btn-primary text-sm">
                    Inspect 3D CAD
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <Link href="/departments" className="vd-btn vd-btn-ghost text-sm">
                    Explore Divisions
                  </Link>
                  <Link
                    href="/apply"
                    className="font-mono-tech text-[11px] uppercase tracking-[0.16em] px-3 py-2 transition-colors hover:underline"
                    style={{ color: "var(--orange)" }}
                  >
                    Join Engineering Team →
                  </Link>
                </div>
              </div>

              {/* Studio kart centerpiece */}
              <div className="lg:col-span-6 relative">
                <div
                  className="relative rounded-[24px] p-5 sm:p-7 overflow-hidden"
                  style={{
                    background:
                      "radial-gradient(ellipse 80% 75% at 50% 52%, #ffffff 0%, #f8f5ec 74%, #eeeae0 100%)",
                    border: "1px solid rgba(10,10,10,0.07)",
                    boxShadow: "var(--shadow-md)",
                  }}
                >
                  {/* Floating glass badge pills */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span
                      className="px-3 py-1 rounded-full font-mono-tech text-[10px] font-bold uppercase tracking-[0.16em]"
                      style={{
                        background: "rgba(255,255,255,0.92)",
                        border: "1px solid var(--line)",
                        color: "var(--ink)",
                      }}
                    >
                      RUDRA #02 · CV PLATFORM
                    </span>
                    <span
                      className="px-3 py-1 rounded-full font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]"
                      style={{
                        background: "var(--orange-soft)",
                        border: "1px solid var(--orange-mid)",
                        color: "var(--orange)",
                      }}
                    >
                      85 KG · 120 KM/H
                    </span>
                  </div>

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/departments/components/rudra_kart.png"
                    alt="Vayu Drifters Rudra #02 competition go-kart studio view"
                    className="w-full h-auto max-h-[290px] object-contain mx-auto select-none"
                    style={{ filter: "drop-shadow(0 20px 26px rgba(10,10,10,0.16))" }}
                  />
                </div>
              </div>
            </div>

            {/* Primary 4-column telemetry matrix (migrated from landing) */}
            <div
              className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden mb-4"
              style={{
                border: "1px solid var(--line)",
                borderRadius: "var(--r-md)",
                background: "var(--surface)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              {brochure.home.kart3d.specs.slice(0, 4).map((item, i) => (
                <div
                  key={item.label}
                  className="p-5 sm:p-6"
                  style={{
                    borderRight: i < 3 ? "1px solid var(--line)" : "none",
                    borderBottom: "1px solid var(--line-soft)",
                  }}
                >
                  <div
                    className="font-mono-tech text-[0.58rem] uppercase tracking-widest mb-2"
                    style={{ color: "var(--ink-mute-2)" }}
                  >
                    {item.label}
                  </div>
                  <div
                    className="font-display font-black text-lg sm:text-xl uppercase leading-tight mb-1"
                    style={{ color: "var(--ink)" }}
                  >
                    {item.value}
                  </div>
                  <div className="font-mono-tech text-[0.7rem]" style={{ color: "var(--orange)" }}>
                    {item.detail}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick hardware highlights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {QUICK_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 p-3.5 rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.88)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <div
                    className="flex items-center justify-center shrink-0 rounded-lg"
                    style={{
                      width: 34,
                      height: 34,
                      background: "var(--orange-soft)",
                      border: "1px solid var(--orange-mid)",
                    }}
                  >
                    <Zap className="w-3.5 h-3.5" style={{ color: "var(--orange)" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="font-mono-tech text-[0.58rem] uppercase tracking-wider"
                      style={{ color: "var(--ink-mute-2)" }}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs font-semibold truncate" style={{ color: "var(--ink)" }}>
                      {item.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── BAND 2: INTERACTIVE SUBSYSTEM DEEP DIVE ── */}
        <section
          className="py-16 md:py-20 px-4 md:pl-22 md:pr-10"
          style={{ background: "var(--bg)", borderBottom: "1px solid var(--line)" }}
        >
          <SpecsShowcaseClient />
        </section>

        {/* ── BAND 3: FULL 3-COLUMN SUBSYSTEM LEDGER ── */}
        <section
          className="py-16 md:py-20 px-4 md:pl-22 md:pr-10"
          style={{ background: "var(--surface)", borderBottom: "1px solid var(--line)" }}
        >
          <div className="vd-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
              <div>
                <div className="vd-eyebrow mb-2.5">03 — Subsystem Dossier</div>
                <h2 className="vd-heading text-[clamp(1.9rem,3.4vw,2.8rem)]">
                  Full Technical{" "}
                  <span style={{ color: "var(--orange)" }}>Ledger</span>
                </h2>
              </div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--ink-muted)" }}>
                IKR 2026 Verified Build Spec
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[
                { icon: Disc,   code: "01", title: "Braking System",     specs: brochure.specsPage.braking },
                { icon: Wrench, code: "02", title: "Rigid Chassis Core", specs: brochure.specsPage.chassis },
                { icon: Flame,  code: "03", title: "Raw Powertrain",     specs: brochure.specsPage.engine  },
              ].map(({ icon: Icon, code, title, specs }) => (
                <div key={title} className="vd-card p-6 sm:p-7 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5 pb-4" style={{ borderBottom: "1px solid var(--line)" }}>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            background: "var(--orange-soft)",
                            border: "1px solid var(--orange-mid)",
                          }}
                        >
                          <Icon className="w-4 h-4" style={{ color: "var(--orange)" }} />
                        </div>
                        <h3 className="font-display font-black text-lg uppercase tracking-tight" style={{ color: "var(--ink)" }}>
                          {title}
                        </h3>
                      </div>
                      <span className="font-mono-tech text-[10px] font-bold" style={{ color: "var(--orange)" }}>
                        /{code}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {specs.map((s) => (
                        <div
                          key={s.label}
                          className="vd-inset px-3.5 py-2.5 flex justify-between items-center gap-3"
                        >
                          <span
                            className="font-mono-tech text-[0.65rem] flex items-center gap-1.5 min-w-0 uppercase tracking-wider"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            <span style={{ color: "var(--orange)", fontSize: "0.7rem" }}>›</span>
                            {s.label}
                          </span>
                          <span
                            className="text-xs font-bold text-right shrink-0"
                            style={{ color: "var(--ink)" }}
                          >
                            {s.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── BAND 4: INTERACTIVE 3D CAD SUBSYSTEM VIEWERS ── */}
        <section
          id="cad-bay"
          className="py-16 md:py-20 px-4 md:pl-22 md:pr-10"
          style={{ background: "var(--bg)", borderBottom: "1px solid var(--line)" }}
        >
          <div className="vd-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
              <div>
                <div className="vd-eyebrow mb-2.5">04 — 3D CAD Inspection Bay</div>
                <h2 className="vd-heading text-[clamp(1.9rem,3.4vw,2.8rem)]">
                  Interactive{" "}
                  <span style={{ color: "var(--orange)" }}>Subsystems</span>
                </h2>
              </div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--ink-muted)" }}>
                Drag Any Viewport to Orbit 360°
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <FbxViewer
                modelUrl={brochure.specsPage.rotorFbx}
                label="SS304 Custom Rotor Plate"
                heightClass="h-[300px]"
                initialRotation={[-0.25, 0, 0]}
                variant="studio"
              />
              <FbxViewer
                modelUrl={brochure.specsPage.chassisFbx}
                label="IKR 2025 Spec Chassis"
                heightClass="h-[300px]"
                initialRotation={[Math.PI / 2, 0, 0]}
                variant="studio"
              />
              <FbxViewer
                modelUrl={brochure.specsPage.engineFbx}
                label="Hero Xtreme 160R 4V Engine"
                heightClass="h-[300px]"
                initialRotation={[-Math.PI / 2, 0, 0]}
                variant="studio"
              />
            </div>
          </div>
        </section>

        {/* ── BAND 5: CAD & 3D FBX ASSEMBLY DOWNLOADS ── */}
        <section
          className="py-16 md:py-20 px-4 md:pl-22 md:pr-10"
          style={{ background: "var(--surface)", borderBottom: "1px solid var(--line)" }}
        >
          <div className="vd-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="flex items-start gap-3.5">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    background: "var(--orange-soft)",
                    border: "1px solid var(--orange-mid)",
                  }}
                >
                  <Box className="w-5 h-5" style={{ color: "var(--orange)" }} />
                </div>
                <div>
                  <div className="vd-eyebrow mb-1">05 — Engineering Repository</div>
                  <h2 className="vd-heading text-2xl sm:text-3xl">
                    CAD &amp; 3D FBX Assemblies
                  </h2>
                </div>
              </div>
              <span className="font-mono-tech text-[10.5px] uppercase tracking-[0.15em]" style={{ color: "var(--ink-muted)" }}>
                Direct Download · Autodesk FBX
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CAD_ASSETS.map((asset) => (
                <a
                  key={asset.name}
                  href={encodeURI(asset.file)}
                  download
                  className="vd-glow-card p-5 flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <Cpu className="w-4 h-4" style={{ color: "var(--orange)" }} />
                      <span className="vd-badge vd-badge-orange">{asset.size}</span>
                    </div>
                    <div
                      className="font-display font-black text-base uppercase leading-snug mb-2 group-hover:text-[#FF4F00] transition-colors"
                      style={{ color: "var(--ink)" }}
                    >
                      {asset.name}
                    </div>
                  </div>

                  <div
                    className="pt-3 mt-3 flex items-center justify-between gap-2 font-mono-tech text-[0.6rem] uppercase tracking-wider"
                    style={{
                      borderTop: "1px solid var(--line-soft)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    <span className="truncate">{asset.file}</span>
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--orange)" }} />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ── BAND 6: CLOSING DARK EDITORIAL CTA BANNER ── */}
        <section
          className="py-20 px-4 md:pl-22 md:pr-10"
          style={{ background: "#0e0e11", color: "#fff" }}
        >
          <div className="vd-container flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="vd-eyebrow mb-3" style={{ color: "#ff8f4d" }}>
                2027 Dual Architecture · CV + EV
              </div>
              <h2
                className="vd-heading text-[clamp(2.2rem,4vw,3.3rem)] mb-4"
                style={{ color: "#fff", lineHeight: 0.96 }}
              >
                ENGINEER{" "}
                <span style={{ color: "#FF4F00" }}>NEXT SEASON</span>
              </h2>
              <p className="text-sm md:text-base leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
                Help refine Rudra&apos;s combustion telemetry or pioneer our first high-voltage EV go-kart platform with the Vayu Drifters build crew.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/apply" className="vd-btn vd-btn-primary flex items-center gap-2 text-sm">
                Apply to Join
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/departments"
                className="flex items-center gap-2 text-sm rounded-full px-4 py-2"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.18)",
                  color: "#fff",
                  fontWeight: 600,
                }}
              >
                Departments
              </Link>
              <Link
                href="/login"
                className="flex items-center gap-2 text-sm rounded-full px-4 py-2 opacity-80 hover:opacity-100 transition-opacity"
                style={{
                  background: "transparent",
                  border: "1px solid rgba(255,255,255,0.16)",
                  color: "#fff",
                  fontWeight: 500,
                }}
              >
                <Lock className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                Team Portal
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
