import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import brochure from "@/data/brochure_data.json";
import { resolveTeamImage } from "@/lib/brochureAssets";
import { ArrowRight, ArrowUpRight, Lock } from "lucide-react";

export default function TeamPage() {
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
          <div className="vd-container">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="vd-wordmark-thin text-[0.7rem] tracking-[0.2em]">VAYU —</span>
                  <span className="vd-eyebrow">06 Divisions · Studio Crew</span>
                </div>
                <h1
                  className="vd-heading"
                  style={{ fontSize: "clamp(2.4rem, 4.6vw, 3.8rem)" }}
                >
                  Crew &amp; <span style={{ color: "var(--orange)" }}>Leadership</span>
                </h1>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link href="/departments" className="vd-btn vd-btn-ghost vd-btn-sm flex items-center gap-2">
                  Explore Divisions <ArrowUpRight className="w-3.5 h-3.5" style={{ color: "var(--orange)" }} />
                </Link>
                <Link href="/login" className="vd-btn vd-btn-ghost vd-btn-sm flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" style={{ color: "var(--orange)" }} />
                  Team Portal
                </Link>
                <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                  Apply Now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Studio cutout cards */}
        <section className="py-14 md:py-16 px-4 md:pl-22 md:pr-10">
          <div className="vd-container space-y-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {brochure.teamPage.map((member) => (
                <Link
                  key={member.name}
                  href={`/departments?dept=${member.deptSlug}`}
                  className="vd-glow-card overflow-hidden group block"
                >
                  <div
                    className="aspect-[4/3.5] overflow-hidden pt-4 px-4 flex items-end justify-center"
                    style={{
                      background:
                        "radial-gradient(ellipse 80% 72% at 50% 44%, #ffffff 0%, #f5f3ed 72%, #ece9df 100%)",
                      borderBottom: "1px solid var(--line-soft)",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveTeamImage(member.image)}
                      alt={member.name}
                      className="h-full w-auto max-w-full object-contain object-bottom group-hover:scale-[1.03] transition-transform duration-500 select-none"
                      style={{ filter: "drop-shadow(0 12px 18px rgba(10,10,10,0.12))" }}
                    />
                  </div>
                  <div className="p-5 flex items-center justify-between gap-3">
                    <div>
                      <div
                        className="font-mono-tech text-[0.6rem] font-semibold uppercase tracking-[0.16em] mb-1"
                        style={{ color: "var(--orange)" }}
                      >
                        {member.role}
                      </div>
                      <h2 className="font-display font-black text-lg uppercase" style={{ color: "var(--ink)" }}>
                        {member.name}
                      </h2>
                    </div>
                    <span
                      className="p-2 rounded-full transition-colors border"
                      style={{
                        borderColor: "var(--line)",
                        color: "var(--ink-muted)",
                      }}
                    >
                      <ArrowUpRight className="w-4 h-4 group-hover:text-[#FF4F00] transition-colors" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Join CTA card */}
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
