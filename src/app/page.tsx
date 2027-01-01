import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import ScrollSpiralHero, { type SpiralCardDef } from "@/components/ScrollSpiralHero";
import LeadershipLineupSection from "@/components/LeadershipLineupSection";
import TimelineTrackSection from "@/components/TimelineTrackSection";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import LogoCrest3D from "@/components/LogoCrest3D";
import brochure from "@/data/brochure_data.json";
import { ArrowRight } from "lucide-react";

const SPIRAL_CARDS: SpiralCardDef[] = [
  { label: "Braking",     icon: "Braking", tagline: "180MM\nHYDRAULIC DISC",            href: "/specs" },
  { label: "Engine",      icon: "Engine",  tagline: "163.2 CC 4-STROKE\nHERO XTREME · ~15 PS", href: "/specs" },
  { label: "IKR 2026",    icon: "Trophy",  tagline: "AIR 2 COST & MFG\nAIR 4 DESIGN (88/100)", href: "/specs" },
  { label: "Chassis",     icon: "Chassis", tagline: "20×40×1.5 MM STEEL\nMIG WELDED FRAME",   href: "/specs" },
  { label: "About Team",  icon: "UserPlus",tagline: "VIT BHOPAL\nMOTORSPORT",            href: "/#about" },
  { label: "Departments", icon: "Layers",  tagline: "06 DIVISIONS\n55+ MEMBERS",          href: "/departments" },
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
          modelUrl="/models/go-kart.glb?v=3"
          cards={SPIRAL_CARDS}
          wordmarkTop="VAYU"
          wordmarkPixel="DRIFTERS"
        />
      </div>

      {/* ── ABOUT — full-width centered editorial split ───────────────── */}
      <section
        id="about"
        className="py-20 px-4 md:pl-22 md:pr-10"
        style={{ background: "var(--bg)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}
      >
        <div className="vd-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 flex items-center justify-center">
            <LogoCrest3D />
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

      {/* ── LEADERSHIP — interactive hover silhouette lineup (Variation A) ── */}
      <LeadershipLineupSection eyebrow="02 — FACULTY & CREW LEADS" sectionId="leadership" />

      {/* ── TIMELINE + IKR 2026 ACHIEVEMENTS TRACK ─────────────────────── */}
      <TimelineTrackSection />

      {/* ── APPLY CTA — minimal light studio card ──────────────────────── */}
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
              <div className="vd-eyebrow mb-2">Ready to Race?</div>
              <h2 className="vd-heading text-2xl sm:text-3xl">
                Become Part <span style={{ color: "var(--orange)" }}>of the Crew</span>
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

      <PublicFooter />
    </div>
  );
}
