import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import LeadershipLineupSection from "@/components/LeadershipLineupSection";
import { ArrowRight } from "lucide-react";

export default function TeamPage() {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <PublicNavbar />
      <FloatingSideMenu />

      <main className="flex-1">
        {/* Interactive Variation A Leadership Lineup (Faculty Advisor + 6 HODs) */}
        <LeadershipLineupSection eyebrow="VAYU — FACULTY & CREW LEADS" sectionId="team-lineup" />

        {/* Join CTA card */}
        <section className="pt-10 md:pt-12 pb-16 px-4 md:pl-22 md:pr-10">
          <div className="vd-container">
            <div
              className="vd-card p-8 flex flex-col md:flex-row items-center justify-between gap-6"
              style={{
                background: "var(--surface)",
              }}
            >
              <div>
                <div className="vd-eyebrow mb-2">Open Positions · 2027 CV + EV</div>
                <h2 className="vd-heading text-2xl sm:text-3xl">
                  Want to Join <span style={{ color: "var(--orange)" }}>Vayu Drifters</span>?
                </h2>
                <p className="text-sm mt-2 max-w-lg leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  Submit your recruitment application directly on-site using your VIT Bhopal registration number, or explore each technical division interactively.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                  Apply Now <ArrowRight className="w-3.5 h-3.5" />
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
