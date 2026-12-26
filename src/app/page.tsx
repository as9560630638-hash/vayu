import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FbxViewer from "@/components/FbxViewer";
import AnimateOnScroll from "@/components/AnimateOnScroll";
import ScrollSpiralHero, { type SpiralCardDef } from "@/components/ScrollSpiralHero";
import RacingSceneSection from "@/components/RacingSceneSection";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import brochure from "@/data/brochure_data.json";
import { resolveTeamImage } from "@/lib/brochureAssets";
import { ArrowRight, Download, Lock, Zap } from "lucide-react";

const SPIRAL_CARDS: SpiralCardDef[] = [
  { label: "Braking",     icon: "Braking", tagline: "180MM\nHYDRAULIC DISC",            href: "/specs" },
  { label: "Engine",      icon: "Engine",  tagline: "166CC 4-STROKE\n16.9 PS @ 8,500 RPM" },
  { label: "Top Speed",   icon: "Speed",   tagline: "120 KM/H\n0-100 IN 4.2S" },
  { label: "Chassis",     icon: "Chassis", tagline: "CHROMOLY STEEL\n85 KG FRAME",       href: "/specs" },
  { label: "About Team",  icon: "UserPlus",tagline: "VIT BHOPAL\nMOTORSPORT",            href: "/team" },
  { label: "Departments", icon: "Layers",  tagline: "CV + EV BUILD\n45+ ENGINEERS",     href: "/departments" },
  { label: "Timeline",    icon: "Clock",   tagline: "FROM 2024\nTO IKR 2025" },
  { label: "Crew",        icon: "UserPlus",tagline: "15 LEADS\nFULL ROSTER",             href: "/team" },
  { label: "Achievement I",   icon: "Trophy", image: "/achievements/01.jpg" },
  { label: "Achievement II",  icon: "Trophy", image: "/achievements/02.jpg" },
  { label: "Achievement III", icon: "Trophy", image: "/achievements/03.jpg" },
];

export default function HomePage() {
  const featuredCrew = brochure.teamPage.filter((m) => m.featuredOnHome);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <PublicNavbar />
      <FloatingSideMenu />

      {/* ── HERO — scroll-driven 3D spiral of glass cards + GLB vehicle ── */}
      <div id="hero">
        <ScrollSpiralHero
          modelUrl="/models/batmobile.glb"
          cards={SPIRAL_CARDS}
          wordmarkTop="VAYU"
          wordmarkPixel="DRIFTERS"
        />
      </div>

      {/* ── RACING ENVIRONMENT — sticky R3F canvas + 60/40 panels ─────── */}
      <RacingSceneSection
        modelUrl="/models/batmobile.glb"
        panels={[
          {
            eyebrow: "01 — Vision",
            heading: "Fueling Innovation,\nEngineering Excellence",
            body: "We design and build high-performance go-karts across combustion and electric drivetrains — fifteen leads, forty-five engineers, one chassis philosophy.",
          },
          {
            eyebrow: "02 — Terrain",
            heading: "Built for the\nFull Season",
            body: "From rolling dirt to grip-asphalt sprints. Chromoly chassis, 180mm hydraulic discs, a 166cc four-stroke tuned for the mid-corner — the kart that shows up to IKR and leaves with a trophy.",
          },
          {
            eyebrow: "03 — Crew",
            heading: "Forty-Five Engineers,\nOne Garage",
            body: "CV and EV builds, electronics, strategy, media — a cross-disciplinary crew turning midnight CAD sessions into podium finishes.",
          },
        ]}
      />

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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {brochure.home.about.metrics.map((m, i) => (
              <div
                key={m.label}
                className="text-center md:text-left vd-stat-animated"
                style={{
                  borderRight: i < 3 ? "1px solid var(--line)" : "none",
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

      {/* ── ABOUT ──────────────────────────────────────────────────────── */}
      <section
        id="about"
        className="vd-section"
        style={{
          borderBottom: "1px solid var(--line)",
          background: "var(--bg)",
        }}
      >
        <div className="vd-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            <AnimateOnScroll variant="left">
            <div>
              <div className="vd-eyebrow mb-4">01 — Identity</div>
              <h2 className="vd-heading text-[clamp(2rem,5vw,3.5rem)] mb-10">
                {brochure.home.about.subtitle}
              </h2>
              <div className="space-y-6">
                {brochure.home.about.pillars.map((pillar, i) => (
                  <div key={pillar.title} className="flex gap-5 items-start group">
                    <div
                      className="shrink-0 font-mono-tech text-[0.68rem] font-bold pt-1"
                      style={{ color: "var(--orange)", minWidth: "1.6rem" }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div
                      className="flex-1 pb-6"
                      style={{ borderBottom: i < 2 ? "1px solid var(--line)" : "none" }}
                    >
                      <div
                        className="font-display font-black text-base uppercase tracking-wide mb-2 group-hover:text-[#FF4F00] transition-colors"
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
            </AnimateOnScroll>

            <AnimateOnScroll variant="right" delay={150}>
            <div>
              <div className="vd-glow-card p-8 mb-5">
                <div className="vd-eyebrow mb-3">CV &amp; EV Divisions</div>
                <div className="flex items-baseline gap-3 mb-6">
                  <span className="vd-stat-num text-6xl" style={{ color: "var(--ink)" }}>45+</span>
                  <span
                    className="text-sm font-mono-tech uppercase tracking-wider"
                    style={{ color: "var(--orange)" }}
                  >
                    engineers
                  </span>
                </div>
                <div className="space-y-2.5">
                  {brochure.home.departmentsOverview.technical.map((dept) => (
                    <div key={dept} className="flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--orange)" }} />
                      <span className="text-sm" style={{ color: "var(--ink-soft)" }}>{dept}</span>
                    </div>
                  ))}
                  {brochure.home.departmentsOverview.nonTechnical.map((dept) => (
                    <div key={dept} className="flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--ink-mute-2)" }} />
                      <span className="text-sm" style={{ color: "var(--ink-muted)" }}>{dept}</span>
                    </div>
                  ))}
                </div>
                <Link
                  href="/departments"
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-mono-tech uppercase tracking-widest transition-colors"
                  style={{ color: "var(--orange)" }}
                >
                  View All Departments <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="vd-glow-card p-6">
                <div className="vd-eyebrow mb-5">Timeline</div>
                <div className="space-y-4 relative">
                  <div
                    className="absolute left-3 top-2 bottom-2 w-px"
                    style={{ background: "var(--orange-mid)" }}
                  />
                  {brochure.home.timeline.map((step) => (
                    <div key={step.year} className="flex gap-5 items-start pl-7 relative">
                      <div
                        className="absolute left-[9px] top-[6px] w-2 h-2 rounded-full"
                        style={{
                          background: step.status === "completed" ? "var(--orange)" : "var(--surface)",
                          border: "1px solid var(--orange)",
                        }}
                      />
                      <div>
                        <div className="font-mono-tech text-[0.65rem] mb-0.5" style={{ color: "var(--orange)" }}>
                          {step.year}
                        </div>
                        <div className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{step.title}</div>
                        <div className="font-mono-tech text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
                          {step.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </AnimateOnScroll>
          </div>
        </div>
      </section>

      {/* ── KART SPECS ─────────────────────────────────────────────────── */}
      <section
        id="specs"
        className="vd-section"
        style={{
          background: "var(--surface)",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <div className="vd-container">
          <AnimateOnScroll variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="vd-eyebrow mb-3">02 — Engineering</div>
              <h2 className="vd-heading text-[clamp(2rem,5vw,3.5rem)]">Kart Specifications</h2>
            </div>
            <Link
              href="/specs"
              className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-widest transition-colors whitespace-nowrap"
              style={{ color: "var(--orange)" }}
            >
              Full Technical Breakdown <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          </AnimateOnScroll>

          {/* 3D Kart CAD */}
          <AnimateOnScroll variant="scale">
          <div className="mb-8 relative">
            <FbxViewer
              modelUrl={brochure.home.kart3d.fbxModel}
              label="Vayu Drifters Go-Kart CAD Assembly"
              heightClass="h-[340px] sm:h-[440px]"
            />
          </div>
          </AnimateOnScroll>

          {/* Spec cells */}
          <div
            className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden"
            style={{
              border: "1px solid var(--line)",
              borderRadius: "var(--r-md)",
              background: "var(--bg-tint)",
            }}
          >
            {brochure.home.kart3d.specs.map((item, i) => (
              <div
                key={item.label}
                className="p-7 vd-lift"
                style={{
                  borderRight:  i < 3 ? "1px solid var(--line)" : "none",
                  borderBottom: i < 2 ? "1px solid var(--line)" : "none",
                  background:   "var(--surface)",
                }}
              >
                <div
                  className="font-mono-tech text-[0.6rem] uppercase tracking-widest mb-4"
                  style={{ color: "var(--ink-mute-2)" }}
                >
                  {item.label}
                </div>
                <div
                  className="font-display font-black text-2xl uppercase leading-tight mb-2"
                  style={{ color: "var(--ink)" }}
                >
                  {item.value}
                </div>
                <div className="font-mono-tech text-xs" style={{ color: "var(--orange)" }}>
                  {item.detail}
                </div>
              </div>
            ))}
          </div>

          {/* Quick spec highlights */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "Rear Brakes",  value: "Hydraulic Disc — 180 mm" },
              { label: "Frame",        value: "Chromoly Steel Tubular" },
              { label: "Engine Model", value: "Hero Xtreme 160R 4V" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-4 p-4 vd-inset">
                <div
                  className="flex items-center justify-center shrink-0 rounded-xl"
                  style={{
                    width: 36, height: 36,
                    background: "var(--orange-soft)",
                    border: "1px solid var(--orange-mid)",
                  }}
                >
                  <Zap className="w-4 h-4" style={{ color: "var(--orange)" }} />
                </div>
                <div>
                  <div
                    className="font-mono-tech text-[0.6rem] uppercase tracking-wider mb-0.5"
                    style={{ color: "var(--ink-mute-2)" }}
                  >
                    {item.label}
                  </div>
                  <div className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED TEAM ──────────────────────────────────────────────── */}
      <section
        id="team"
        className="vd-section"
        style={{
          borderBottom: "1px solid var(--line)",
          background: "var(--bg)",
        }}
      >
        <div className="vd-container">
          <AnimateOnScroll variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="vd-eyebrow mb-3">03 — Crew</div>
              <h2 className="vd-heading text-[clamp(2rem,5vw,3.5rem)]">Leadership</h2>
            </div>
            <Link
              href="/team"
              className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-widest transition-colors"
              style={{ color: "var(--orange)" }}
            >
              Meet the Full Crew <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          </AnimateOnScroll>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {featuredCrew.map((member, idx) => (
              <AnimateOnScroll key={member.name} variant="up" delay={idx * 80}>
              <a
                href={member.linkedin && member.linkedin !== "#" ? member.linkedin : undefined}
                target="_blank"
                rel="noreferrer"
                className="group block overflow-hidden vd-glow-card"
              >
                <div className="aspect-[3/3.6] overflow-hidden" style={{ background: "var(--bg-deep)" }}>
                  <img
                    src={resolveTeamImage(member.image)}
                    alt={member.name}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div
                    className="font-mono-tech text-[0.6rem] uppercase tracking-widest mb-1"
                    style={{ color: "var(--orange)" }}
                  >
                    {member.role}
                  </div>
                  <div className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{member.name}</div>
                </div>
              </a>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ── APPLY CTA ──────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden py-24"
        style={{ background: "var(--ink)", color: "#fff" }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 5% 50%, rgba(255,79,0,0.14) 0%, transparent 60%)," +
              "radial-gradient(ellipse 50% 40% at 95% 50%, rgba(255,79,0,0.08) 0%, transparent 60%)",
          }}
        />
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{ background: "linear-gradient(90deg, #FF4F00 0%, rgba(255,79,0,0.3) 50%, transparent 100%)" }}
        />
        <div className="absolute left-0 top-0 bottom-0 w-[2px]" style={{ background: "#FF4F00" }} />

        <div className="vd-container relative z-10">
          <AnimateOnScroll variant="left">
          <div className="max-w-2xl">
            <div className="vd-eyebrow mb-4">Ready to Race?</div>
            <h2
              className="vd-heading text-[clamp(2.5rem,6vw,5rem)] mb-6"
              style={{ color: "#fff" }}
            >
              BECOME PART<br />
              <span style={{ color: "#FF4F00" }}>OF THE CREW</span>
            </h2>
            <p className="text-lg mb-10 max-w-lg leading-relaxed" style={{ color: "rgba(255,255,255,0.68)" }}>
              Whether you&apos;re into mechanical engineering, electronics, or team management — there&apos;s a place for you at Vayu Drifters.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/apply" className="vd-btn vd-btn-primary flex items-center gap-2 text-sm">
                Apply to Join
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/departments"
                className="flex items-center gap-2 text-sm rounded-full px-5 py-2.5"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.18)",
                  color: "#fff",
                  fontWeight: 600,
                }}
              >
                View Departments
              </Link>
              <a
                href={brochure.brand.pitchDeckPdf}
                download
                className="flex items-center gap-2 text-sm rounded-full px-5 py-2.5 opacity-70 hover:opacity-100 transition-opacity"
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
                className="flex items-center gap-2 text-sm rounded-full px-5 py-2.5 opacity-70 hover:opacity-100 transition-opacity"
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
          </AnimateOnScroll>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
