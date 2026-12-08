import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import brochure from "@/data/brochure_data.json";
import { resolveTeamImage } from "@/lib/brochureAssets";
import { ArrowRight, ExternalLink, Lock } from "lucide-react";

export default function TeamPage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* Page hero */}
        <div className="relative overflow-hidden vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,79,0,0.15)" }}>
          <div className="vd-speed-lines absolute inset-0 opacity-40 pointer-events-none" />
          <div className="vd-container py-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="vd-eyebrow mb-3">VIT Bhopal Motorsports</div>
                <h1 className="vd-heading text-5xl sm:text-6xl">
                  Crew &amp;<br /><span style={{ color: "#FF4F00" }}>Leadership</span>
                </h1>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="vd-btn vd-btn-ghost vd-btn-sm flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                  Team Login
                </Link>
                <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                  Apply Now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="vd-container py-14 space-y-12">

          {/* Member grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {brochure.teamPage.map((member) => (
              <div key={member.name} className="vd-glow-card overflow-hidden group">
                <div className="aspect-[4/4.2] overflow-hidden" style={{ background: "var(--surface-2)" }}>
                  <img
                    src={resolveTeamImage(member.image)}
                    alt={member.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    style={{ filter: "grayscale(15%)" }}
                  />
                </div>
                <div className="p-5 flex items-center justify-between gap-3">
                  <div>
                    <div className="vd-eyebrow text-[0.55rem] mb-0.5">{member.role}</div>
                    <h2 className="font-display font-black text-base uppercase text-white">{member.name}</h2>
                  </div>
                  {member.linkedin && member.linkedin !== "#" && (
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 transition-colors border border-white/15 text-white/60 hover:border-[#FF4F00] hover:text-[#FF4F00]"
                      aria-label={`${member.name} LinkedIn`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Join CTA */}
          <div className="vd-card p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <div className="vd-eyebrow mb-2">Open Positions</div>
              <h2 className="vd-heading text-2xl sm:text-3xl">
                Want to Join <span style={{ color: "#FF4F00" }}>Vayu Drifters</span>?
              </h2>
              <p className="text-sm mt-2 max-w-lg leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
                Submit your recruitment application directly on-site using your VIT Bhopal registration number. Already a whitelisted member? Sign in to check your fee balance and attendance.
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                Apply Now <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/login" className="vd-btn vd-btn-ghost vd-btn-sm">
                Team Login
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
