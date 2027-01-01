import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, ArrowUpRight, Download, Lock, Mail, MapPin, Phone, Send } from "lucide-react";

export default function ContactPage() {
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
          <div className="vd-container flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="vd-wordmark-thin text-[0.7rem] tracking-[0.2em]">VAYU —</span>
                <span className="vd-eyebrow">Connect &amp; Sponsor</span>
              </div>
              <h1
                className="vd-heading"
                style={{ fontSize: "clamp(2.4rem, 4.6vw, 3.8rem)" }}
              >
                Contact <span style={{ color: "var(--orange)" }}>Vayu Drifters</span>
              </h1>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={brochure.brand.pitchDeckPdf}
                download
                className="vd-btn vd-btn-ghost vd-btn-sm inline-flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5" style={{ color: "var(--orange)" }} />
                Sponsorship Deck
              </a>
              <Link
                href="/apply"
                className="vd-btn vd-btn-primary vd-btn-sm inline-flex items-center gap-2"
              >
                Apply Now
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Studio contact cards */}
        <section className="py-14 md:py-16 px-4 md:pl-22 md:pr-10">
          <div className="vd-container">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Paddock HQ */}
              <div className="vd-glow-card p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-6">
                  <div>
                    <div className="vd-eyebrow text-[0.58rem] mb-1.5">Location</div>
                    <h2 className="vd-heading text-2xl" style={{ color: "var(--ink)" }}>
                      Paddock <span style={{ color: "var(--orange)" }}>HQ</span>
                    </h2>
                  </div>

                  <div className="space-y-4 text-sm" style={{ color: "var(--ink-soft)" }}>
                    <div className="flex items-start gap-3">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: "var(--orange-soft)", color: "var(--orange)" }}
                      >
                        <MapPin className="w-4 h-4" />
                      </span>
                      <span className="pt-1 leading-relaxed">{brochure.brand.location}</span>
                    </div>

                    <div className="flex items-start gap-3">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: "var(--orange-soft)", color: "var(--orange)" }}
                      >
                        <Phone className="w-4 h-4" />
                      </span>
                      <div className="space-y-1">
                        <div>
                          <a
                            href={`tel:${brochure.brand.phone.replace(/\s+/g, "")}`}
                            className="hover:text-[#FF4F00] transition-colors font-mono-tech text-sm"
                          >
                            {brochure.brand.phone}
                          </a>
                          <span className="ml-2 text-xs" style={{ color: "var(--ink-muted)" }}>
                            — Manas Raturi (Primary SPOC · Captain EV)
                          </span>
                        </div>
                        <div>
                          <a
                            href="tel:+919811503523"
                            className="hover:text-[#FF4F00] transition-colors font-mono-tech text-sm"
                          >
                            +91 98115 03523
                          </a>
                          <span className="ml-2 text-xs" style={{ color: "var(--ink-muted)" }}>
                            — Akshaj Chaudhary (Captain CV)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: "var(--orange-soft)", color: "var(--orange)" }}
                      >
                        <Mail className="w-4 h-4" />
                      </span>
                      <a
                        href={`mailto:${brochure.brand.email}`}
                        className="hover:text-[#FF4F00] transition-colors font-medium"
                      >
                        {brochure.brand.email}
                      </a>
                    </div>
                  </div>
                </div>

                <div
                  className="pt-5 flex flex-wrap items-center justify-between gap-3"
                  style={{ borderTop: "1px solid var(--line)" }}
                >
                  <div>
                    <div className="mb-2.5">
                      <span className="vd-eyebrow text-[0.55rem]">Sponsorship Brochure</span>
                    </div>
                    <a
                      href={brochure.brand.pitchDeckPdf}
                      download
                      className="vd-btn vd-btn-primary vd-btn-sm inline-flex items-center gap-2"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Pitch Deck
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={brochure.brand.socials.instagram}
                      target="_blank"
                      rel="noreferrer"
                      className="vd-btn vd-btn-ghost vd-btn-xs inline-flex items-center gap-1"
                    >
                      Instagram <ArrowUpRight className="w-3 h-3" />
                    </a>
                    <a
                      href={brochure.brand.socials.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="vd-btn vd-btn-ghost vd-btn-xs inline-flex items-center gap-1"
                    >
                      LinkedIn <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Recruitment */}
              <div className="vd-glow-card p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="vd-eyebrow text-[0.58rem] mb-1.5">Join the Team</div>
                    <h2 className="vd-heading text-2xl">Student Recruitment</h2>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                    Students looking to join our Combustion Vehicle (CV), Electric Vehicle (EV), or Corporate divisions across our 6 core teams can apply directly through our internal recruitment portal.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {brochure.departmentsPage.map((dept) => (
                      <Link
                        key={dept.name}
                        href={`/apply?subTeam=${encodeURIComponent(dept.name)}`}
                        className="px-2.5 py-1 rounded-full font-mono-tech text-[0.62rem] uppercase tracking-wider transition-colors hover:border-[#FF4F00] hover:text-[#FF4F00]"
                        style={{
                          background: "var(--bg-tint)",
                          border: "1px solid var(--line)",
                          color: "var(--ink-soft)",
                        }}
                      >
                        {dept.name}
                      </Link>
                    ))}
                  </div>
                </div>

                <div
                  className="pt-5 flex flex-wrap items-center justify-between gap-4"
                  style={{ borderTop: "1px solid var(--line)" }}
                >
                  <Link
                    href="/apply"
                    className="vd-btn vd-btn-primary vd-btn-sm inline-flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Go to Application <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 font-mono-tech text-[0.62rem] uppercase tracking-wider hover:underline"
                    style={{ color: "var(--orange)" }}
                  >
                    <Lock className="w-3 h-3" />
                    Sign in to Team Portal →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
