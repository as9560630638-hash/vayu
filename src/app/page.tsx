import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import ScrollSpiralHero, { type SpiralCardDef } from "@/components/ScrollSpiralHero";
import TimelineTrackSection from "@/components/TimelineTrackSection";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, Download, Lock } from "lucide-react";

const SPIRAL_CARDS: SpiralCardDef[] = [
  { label: "Braking",     icon: "Braking", tagline: "180MM\nHYDRAULIC DISC",            href: "/specs" },
  { label: "Engine",      icon: "Engine",  tagline: "166CC 4-STROKE\n16.9 PS @ 8,500 RPM", href: "/specs" },
  { label: "Top Speed",   icon: "Speed",   tagline: "120 KM/H\n0-100 IN 4.2S",            href: "/specs" },
  { label: "Chassis",     icon: "Chassis", tagline: "CHROMOLY STEEL\n85 KG FRAME",       href: "/specs" },
  { label: "About Team",  icon: "UserPlus",tagline: "VIT BHOPAL\nMOTORSPORT",            href: "/#about" },
  { label: "Departments", icon: "Layers",  tagline: "06 DIVISIONS\n45+ ENGINEERS",        href: "/departments" },
  { label: "Timeline",    icon: "Clock",   tagline: "2024 FOUNDED\nTO 2027 EV",             href: "/#timeline" },
  { label: "Team Leads",  icon: "UserPlus",tagline: "CV & EV\nDIVISION HODS",            href: "/departments" },
  { label: "IKR · Award I",   icon: "Trophy", tagline: "BEST WOMAN\nRIYA VERMA · ₹5,000",  href: "/#achievements" },
  { label: "IKR · Award II",  icon: "Trophy", tagline: "ISIE FUTURE\nAWARD · ₹5,000",      href: "/#achievements" },
  { label: "IKR · Award III", icon: "Trophy", tagline: "RUNNER-UP\nCOST & MFG TROPHY",     href: "/#achievements" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <PublicNavbar />
      <FloatingSideMenu />

      {/* ── HERO — scroll-driven 3D spiral of glass cards + GLB go-kart ── */}
      <div id="hero">
        <ScrollSpiralHero
          modelUrl="/models/go-kart.glb"
          cards={SPIRAL_CARDS}
          wordmarkTop="VAYU"
          wordmarkPixel="DRIFTERS"
        />
      </div>

      {/* ── SHORT INTRO STRIP (bridge from hero to about) ──────────────── */}
      <section
        className="relative"
        style={{
          background: "var(--surface)",
          borderTop: "1px solid var(--line)",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <div className="vd-container py-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {brochure.home.about.metrics.map((m, i) => (
              <div
                key={m.label}
                className="text-center sm:text-left vd-stat-animated"
                style={{
                  borderRight: i < 2 ? "1px solid var(--line)" : "none",
                  paddingLeft:  i > 0 ? 24 : 0,
                }}
              >
                <div className="vd-stat-num text-3xl md:text-4xl">{m.number}</div>
                <div
                  className="font-mono-tech text-[0.6rem] uppercase tracking-widest mt-2"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT — full-width centered editorial split ───────────────── */}
      <section
        id="about"
        className="py-20 px-4 md:pl-22 md:pr-10"
        style={{ background: "var(--bg)", borderBottom: "1px solid var(--line)" }}
      >
        <div className="vd-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <div className="vd-eyebrow mb-4">01 — Identity</div>
            <h2 className="vd-heading text-[clamp(2rem,3.6vw,3rem)] mb-6">
              {brochure.home.about.subtitle}
            </h2>
            <div className="flex items-baseline gap-3">
              <span className="vd-stat-num text-4xl" style={{ color: "var(--ink)" }}>45+</span>
              <span className="text-xs font-mono-tech uppercase tracking-wider" style={{ color: "var(--orange)" }}>
                engineers across cv &amp; ev
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {brochure.home.about.pillars.map((pillar, i) => (
              <div key={pillar.title} className="flex gap-4 items-start group">
                <div
                  className="shrink-0 font-mono-tech text-[0.66rem] font-bold pt-1"
                  style={{ color: "var(--orange)", minWidth: "1.6rem" }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div
                  className="flex-1 pb-4"
                  style={{ borderBottom: i < 2 ? "1px solid var(--line)" : "none" }}
                >
                  <div
                    className="font-display font-black text-sm uppercase tracking-wide mb-1 group-hover:text-[#FF4F00] transition-colors"
                    style={{ color: "var(--ink)" }}
                  >
                    {pillar.title}
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                    {pillar.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TIMELINE + IKR 2026 ACHIEVEMENTS TRACK ─────────────────────── */}
      <TimelineTrackSection />

      {/* ── APPLY CTA — centered dark banner ──────────────────────────── */}
      <section
        className="py-20 px-4 md:pl-22 md:pr-10"
        style={{ background: "#0e0e11", color: "#fff" }}
      >
        <div className="vd-container flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="vd-eyebrow mb-3" style={{ color: "#ff8f4d" }}>Ready to Race?</div>
            <h2
              className="vd-heading text-[clamp(2.2rem,4vw,3.4rem)] mb-4"
              style={{ color: "#fff", lineHeight: 0.96 }}
            >
              BECOME PART{" "}
              <span style={{ color: "#FF4F00" }}>OF THE CREW</span>
            </h2>
            <p className="text-sm md:text-base leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
              Whether your focus is CAD &amp; CAE, powertrain, brakes, manufacturing, vehicle dynamics, or corporate operations — there&apos;s a place for you at Vayu Drifters.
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
            <a
              href={brochure.brand.pitchDeckPdf}
              download
              className="flex items-center gap-2 text-sm rounded-full px-4 py-2 opacity-75 hover:opacity-100 transition-opacity"
              style={{
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "#fff",
                fontWeight: 500,
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Pitch Deck
            </a>
            <Link
              href="/login"
              className="flex items-center gap-2 text-sm rounded-full px-4 py-2 opacity-75 hover:opacity-100 transition-opacity"
              style={{
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.15)",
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

      <PublicFooter />
    </div>
  );
}
