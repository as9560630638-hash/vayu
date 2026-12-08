import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FbxViewer from "@/components/FbxViewer";
import AnimateOnScroll from "@/components/AnimateOnScroll";
import brochure from "@/data/brochure_data.json";
import { resolveTeamImage } from "@/lib/brochureAssets";
import { ArrowRight, Download, Lock, Zap } from "lucide-react";

export default function HomePage() {
  const featuredCrew = brochure.teamPage.filter((m) => m.featuredOnHome);

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <PublicNavbar />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col justify-end overflow-hidden" style={{ minHeight: "95vh" }}>
        {/* Background kart image */}
        <img
          src="/hero-gokart.jpg"
          alt="Vayu Drifters Go Kart"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: 0.78 }}
        />
        {/* Diagonal dark overlay — heavy left, lighter right to show image */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(108deg, rgba(0,0,0,0.97) 0%, rgba(0,0,0,0.88) 30%, rgba(0,0,0,0.55) 55%, rgba(0,0,0,0.18) 100%)"
        }} />
        {/* Speed lines */}
        <div className="absolute inset-0 vd-speed-lines opacity-60" />
        {/* Grid */}
        <div className="absolute inset-0 vd-grid-bg opacity-50" />
        {/* Race number bg element */}
        <div
          className="absolute right-[-2rem] top-10 font-mono-tech font-black select-none pointer-events-none hidden lg:block"
          style={{ fontSize: "26rem", lineHeight: 1, color: "rgba(255,79,0,0.04)", letterSpacing: "-0.06em" }}
          aria-hidden
        >
          26
        </div>
        {/* Orange race stripe — left edge */}
        <div className="absolute left-0 top-0 bottom-0 w-[3px] vd-stripe-animated"
          style={{ background: "linear-gradient(to bottom, transparent, #FF4F00 20%, #FF4F00 80%, transparent)" }} />

        {/* Hero content */}
        <div className="relative z-10 vd-container pb-16 pt-24 w-full">
          <div className="max-w-3xl">
            {/* Eyebrow */}
            <div className="flex items-center gap-3 mb-6 vd-hero-eyebrow">
              <div className="vd-eyebrow">VIT Bhopal University</div>
              <div className="h-px flex-1 max-w-[80px]" style={{ background: "rgba(255,79,0,0.4)" }} />
              <div className="vd-eyebrow">Collegiate Motorsport</div>
            </div>

            {/* Main heading — smaller, staggered word entrance */}
            <h1 className="vd-heading text-[clamp(2.2rem,6vw,4.8rem)] mb-7" style={{ overflow: "hidden" }}>
              <span className="vd-hero-word">GO KART</span>
              <span className="vd-hero-word" style={{ color: "#FF4F00", WebkitTextStroke: "1px #FF4F00" }}>
                RACING
              </span>
              <span className="vd-hero-word">TEAM</span>
            </h1>

            {/* Tagline */}
            <p className="text-white/60 text-lg leading-relaxed max-w-lg mb-10 vd-hero-sub">
              {brochure.home.hero.tagline}. Building both
              {" "}<span className="text-white font-semibold">Combustion (CV)</span> and
              {" "}<span className="text-white font-semibold">Electric (EV)</span> go-karts — from CAD to track.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap gap-3 vd-hero-cta">
              <Link href="/apply" className="vd-btn vd-btn-primary flex items-center gap-2">
                JOIN THE TEAM
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/login" className="vd-btn vd-btn-ghost flex items-center gap-2">
                <Lock className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                Team Portal
              </Link>
              <a href={brochure.brand.pitchDeckPdf} download className="vd-btn vd-btn-ghost flex items-center gap-2 opacity-70 hover:opacity-100">
                <Download className="w-3.5 h-3.5" />
                Pitch Deck
              </a>
            </div>
          </div>
        </div>

        {/* Bottom stats strip */}
        <div className="relative z-10 w-full" style={{ borderTop: "1px solid rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.75)", backdropFilter: "blur(12px)" }}>
          <div className="vd-container">
            <div className="grid grid-cols-2 md:grid-cols-4">
              {brochure.home.about.metrics.map((m, i) => (
                <div
                  key={m.label}
                  className="py-5 text-center vd-stat-animated"
                  style={{ borderRight: i < 3 ? "1px solid rgba(255,255,255,0.07)" : "none" }}
                >
                  <div className="vd-stat-num text-3xl sm:text-4xl">{m.number}</div>
                  <div className="font-mono-tech text-[0.6rem] uppercase tracking-widest mt-1.5" style={{ color: "rgba(255,255,255,0.4)" }}>
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── ABOUT ──────────────────────────────────────────────────────────── */}
      <section className="vd-section vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="vd-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
            {/* Left — section label + pillars */}
            <AnimateOnScroll variant="left">
            <div>
              <div className="vd-eyebrow mb-4">01 // Identity</div>
              <h2 className="vd-heading text-[clamp(2rem,5vw,3.5rem)] mb-10">
                {brochure.home.about.subtitle}
              </h2>
              <div className="space-y-5">
                {brochure.home.about.pillars.map((pillar, i) => (
                  <div key={pillar.title} className="flex gap-5 items-start group">
                    <div className="shrink-0 font-mono-tech text-[0.65rem] font-bold pt-1" style={{ color: "rgba(255,79,0,0.5)", minWidth: "1.5rem" }}>
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div className="flex-1 pb-5" style={{ borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
                      <div className="font-display font-black text-base uppercase tracking-wide mb-2 group-hover:text-[#FF4F00] transition-colors">
                        {pillar.title}
                      </div>
                      <p className="text-sm text-white/80 leading-relaxed">{pillar.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            </AnimateOnScroll>

            {/* Right — big accent number + team structure */}
            <AnimateOnScroll variant="right" delay={150}>
            <div>
              <div className="vd-glow-card p-8 mb-6">
                <div className="vd-eyebrow mb-3">CV &amp; EV Divisions</div>
                <div className="flex items-baseline gap-3 mb-5">
                  <span className="vd-stat-num text-6xl">45+</span>
                  <span className="text-sm font-mono-tech uppercase tracking-wider" style={{ color: "rgba(255,79,0,0.75)" }}>engineers</span>
                </div>
                <div className="space-y-2.5">
                  {brochure.home.departmentsOverview.technical.map((dept) => (
                    <div key={dept} className="flex items-center gap-2.5">
                      <div className="w-1 h-1 rounded-full bg-[#FF4F00]" />
                      <span className="text-sm text-white/70">{dept}</span>
                    </div>
                  ))}
                  {brochure.home.departmentsOverview.nonTechnical.map((dept) => (
                    <div key={dept} className="flex items-center gap-2.5">
                      <div className="w-1 h-1 rounded-full" style={{ background: "rgba(255,255,255,0.3)" }} />
                      <span className="text-sm text-white/72">{dept}</span>
                    </div>
                  ))}
                </div>
                <Link
                  href="/departments"
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-mono-tech uppercase tracking-widest text-[#FF4F00] hover:text-white transition-colors"
                >
                  View All Departments <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="vd-glow-card p-6">
                <div className="vd-eyebrow mb-4">Timeline</div>
                <div className="space-y-4 relative">
                  {/* Vertical race line */}
                  <div className="absolute left-3 top-2 bottom-2 w-px" style={{ background: "rgba(255,79,0,0.2)" }} />
                  {brochure.home.timeline.map((step) => (
                    <div key={step.year} className="flex gap-5 items-start pl-7 relative">
                      <div className="absolute left-[9px] top-[6px] w-2 h-2 rounded-full"
                        style={{ background: step.status === "completed" ? "#FF4F00" : "rgba(255,255,255,0.15)", border: "1px solid #FF4F00" }} />
                      <div>
                        <div className="font-mono-tech text-[0.65rem] text-[#FF4F00] mb-0.5">{step.year}</div>
                        <div className="font-semibold text-sm text-white">{step.title}</div>
                        <div className="font-mono-tech text-xs text-white/72">{step.description}</div>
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

      {/* ── KART SPECS ─────────────────────────────────────────────────────── */}
      <section className="vd-section" style={{ background: "#060606", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="vd-container">
          <AnimateOnScroll variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="vd-eyebrow mb-3">02 // Engineering</div>
              <h2 className="vd-heading text-[clamp(2rem,5vw,3.5rem)]">Kart Specifications</h2>
            </div>
            <Link href="/specs" className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-widest text-[#FF4F00] hover:text-white transition-colors whitespace-nowrap">
              Full Technical Breakdown <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          </AnimateOnScroll>

          {/* Interactive 3D Go-Kart Model */}
          <AnimateOnScroll variant="scale">
          <div className="mb-8 relative">
            <FbxViewer
              modelUrl={brochure.home.kart3d.fbxModel}
              label="Vayu Drifters Go-Kart CAD Assembly"
              heightClass="h-[340px] sm:h-[440px]"
            />

            {/* Floating part annotations — decorative overlay */}
            {/* Top-left: Chassis */}
            <div className="pointer-events-none absolute top-[20%] left-5 flex items-center gap-2 hidden sm:flex">
              <div className="text-right">
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest text-white/70 leading-tight">IKR 2025</div>
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest leading-tight" style={{ color: "rgba(255,79,0,0.9)" }}>Tubular Chassis</div>
              </div>
              <div style={{ width: 36, height: 1, borderTop: "1px dashed rgba(255,79,0,0.45)" }} />
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#FF4F00", flexShrink: 0 }} />
            </div>

            {/* Top-right: Engine */}
            <div className="pointer-events-none absolute top-[20%] right-5 flex items-center gap-2 hidden sm:flex">
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#FF4F00", flexShrink: 0 }} />
              <div style={{ width: 36, height: 1, borderTop: "1px dashed rgba(255,79,0,0.45)" }} />
              <div className="text-left">
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest text-white/70 leading-tight">Hero Xtreme 160R</div>
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest leading-tight" style={{ color: "rgba(255,79,0,0.9)" }}>4V Engine</div>
              </div>
            </div>

            {/* Bottom-left: Rotor */}
            <div className="pointer-events-none absolute bottom-[18%] left-5 flex items-center gap-2 hidden sm:flex">
              <div className="text-right">
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest text-white/70 leading-tight">SS304 Custom</div>
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest leading-tight" style={{ color: "rgba(255,79,0,0.9)" }}>Rotor Disc</div>
              </div>
              <div style={{ width: 36, height: 1, borderTop: "1px dashed rgba(255,79,0,0.45)" }} />
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#FF4F00", flexShrink: 0 }} />
            </div>

            {/* Bottom-right: Brakes */}
            <div className="pointer-events-none absolute bottom-[18%] right-5 flex items-center gap-2 hidden sm:flex">
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#FF4F00", flexShrink: 0 }} />
              <div style={{ width: 36, height: 1, borderTop: "1px dashed rgba(255,79,0,0.45)" }} />
              <div className="text-left">
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest text-white/70 leading-tight">Hydraulic Disc</div>
                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest leading-tight" style={{ color: "rgba(255,79,0,0.9)" }}>180 mm Brakes</div>
              </div>
            </div>
          </div>
          </AnimateOnScroll>

          {/* Spec strip — horizontal bordered cells */}
          <div className="grid grid-cols-2 lg:grid-cols-4" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
            {brochure.home.kart3d.specs.map((item, i) => (
              <div
                key={item.label}
                className="p-7 vd-lift"
                style={{
                  borderRight: i < 3 ? "1px solid rgba(255,255,255,0.08)" : "none",
                  background: "linear-gradient(135deg, #0d0d0d 0%, #0a0a0a 100%)"
                }}
              >
                <div className="font-mono-tech text-[0.6rem] uppercase tracking-widest mb-4" style={{ color: "rgba(255,255,255,0.35)" }}>
                  {item.label}
                </div>
                <div className="font-display font-black text-2xl uppercase text-white leading-tight mb-2">
                  {item.value}
                </div>
                <div className="font-mono-tech text-xs" style={{ color: "#FF4F00" }}>{item.detail}</div>
              </div>
            ))}
          </div>

          {/* Quick spec highlights */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Zap, label: "Rear Brakes", value: "Hydraulic Disc — 180 mm" },
              { icon: Zap, label: "Frame", value: "Chromoly Steel Tubular" },
              { icon: Zap, label: "Engine Model", value: "Hero Xtreme 160R 4V" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-4 p-4 vd-inset">
                <div className="w-8 h-8 flex items-center justify-center shrink-0" style={{ background: "rgba(255,79,0,0.1)" }}>
                  <Zap className="w-4 h-4" style={{ color: "#FF4F00" }} />
                </div>
                <div>
                  <div className="font-mono-tech text-[0.6rem] uppercase tracking-wider mb-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>{item.label}</div>
                  <div className="text-sm font-semibold text-white">{item.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED TEAM ──────────────────────────────────────────────────── */}
      <section className="vd-section vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div className="vd-container">
          <AnimateOnScroll variant="up">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="vd-eyebrow mb-3">03 // Crew</div>
              <h2 className="vd-heading text-[clamp(2rem,5vw,3.5rem)]">Leadership</h2>
            </div>
            <Link href="/team" className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-widest text-[#FF4F00] hover:text-white transition-colors">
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
                <div className="aspect-[3/3.6] overflow-hidden" style={{ background: "#0d0d0d" }}>
                  <img
                    src={resolveTeamImage(member.image)}
                    alt={member.name}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    style={{ filter: "grayscale(20%)" }}
                  />
                </div>
                <div className="p-4">
                  <div className="font-mono-tech text-[0.6rem] uppercase tracking-widest mb-1" style={{ color: "#FF4F00" }}>
                    {member.role}
                  </div>
                  <div className="font-semibold text-sm text-white">{member.name}</div>
                </div>
              </a>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* ── APPLY CTA ─────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-24" style={{ background: "#000" }}>
        {/* Orange diagonal accent strip */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(108deg, transparent 55%, rgba(255,79,0,0.07) 55%, rgba(255,79,0,0.12) 70%, rgba(255,79,0,0.07) 70%, transparent 100%)"
        }} />
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #FF4F00, transparent)" }} />
        <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #FF4F00, transparent)" }} />
        <div className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: "#FF4F00" }} />

        <div className="vd-container relative z-10">
          <AnimateOnScroll variant="left">
          <div className="max-w-2xl">
            <div className="vd-eyebrow mb-4">Ready to Race?</div>
            <h2 className="vd-heading text-[clamp(2.5rem,6vw,5rem)] mb-6">
              BECOME PART<br />
              <span style={{ color: "#FF4F00" }}>OF THE CREW</span>
            </h2>
            <p className="text-white/82 text-lg mb-10 max-w-lg leading-relaxed">
              Whether you&apos;re into mechanical engineering, electronics, or team management — there&apos;s a place for you at Vayu Drifters.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/apply" className="vd-btn vd-btn-primary flex items-center gap-2 text-sm">
                Apply to Join
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/departments" className="vd-btn vd-btn-ghost flex items-center gap-2 text-sm">
                View Departments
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
