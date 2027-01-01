import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import FbxViewer from "@/components/FbxViewer";
import SpecsShowcaseClient from "@/components/SpecsShowcaseClient";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, Disc, Flame, Wrench, Zap } from "lucide-react";

const QUICK_HIGHLIGHTS = [
  { label: "Rear Brakes",  value: "180 mm Hydraulic Disc · 2-Piston" },
  { label: "Frame",        value: "20×40×1.5 mm Mild Steel · MIG" },
  { label: "Engine Model", value: "Hero Xtreme 160 cc (163.2 cc · ~15 PS)" },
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
                  Complete engineering specifications for Rudra #02 — pairing a 20×40×1.5 mm mild steel MIG-welded spaceframe and single rear 180 mm hydraulic disc brake with a Hero Xtreme 163.2 cc air-cooled powertrain.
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
                      163.2 CC · 180 MM DISC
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
                label="180 mm Rear Disc Rotor Plate"
                heightClass="h-[300px]"
                initialRotation={[-0.25, 0, 0]}
                variant="studio"
              />
              <FbxViewer
                modelUrl={brochure.specsPage.chassisFbx}
                label="Rudra #02 Tubular Spaceframe"
                heightClass="h-[300px]"
                initialRotation={[Math.PI / 2, 0, 0]}
                variant="studio"
              />
              <FbxViewer
                modelUrl={brochure.specsPage.engineFbx}
                label="Hero Xtreme 160 cc Engine"
                heightClass="h-[300px]"
                initialRotation={[-Math.PI / 2, 0, 0]}
                variant="studio"
              />
            </div>
          </div>
        </section>

        {/* ── BAND 5: MINIMAL LIGHT CTA CARD ── */}
        <section
          className="py-12 md:py-14 px-4 md:pl-22 md:pr-10"
          style={{ background: "var(--bg)" }}
        >
          <div className="vd-container">
            <div
              className="vd-card p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6"
              style={{ background: "var(--surface)" }}
            >
              <div>
                <div className="vd-eyebrow mb-2">2027 CV + EV</div>
                <h2 className="vd-heading text-2xl sm:text-3xl">
                  Engineer <span style={{ color: "var(--orange)" }}>Next Season</span>
                </h2>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                  Apply to Join
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/departments" className="vd-btn vd-btn-ghost vd-btn-sm">
                  Departments
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
