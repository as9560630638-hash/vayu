import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, Download, Mail, MapPin, Phone, Send } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* Page hero */}
        <div className="relative overflow-hidden vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,79,0,0.15)" }}>
          <div className="vd-speed-lines absolute inset-0 opacity-40 pointer-events-none" />
          <div className="vd-container py-14">
            <div className="vd-eyebrow mb-3">Connect &amp; Sponsor</div>
            <h1 className="vd-heading text-5xl sm:text-6xl">
              Contact<br /><span style={{ color: "#FF4F00" }}>Vayu Drifters</span>
            </h1>
          </div>
        </div>

        <div className="vd-container py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">

            {/* Paddock HQ */}
            <div className="vd-card p-8 space-y-6">
              <div>
                <div className="vd-eyebrow text-[0.55rem] mb-1">Location</div>
                <h2 className="vd-heading text-xl" style={{ color: "#FF4F00" }}>Paddock HQ</h2>
              </div>
              <div className="space-y-4 text-sm" style={{ color: "rgba(255,255,255,0.75)" }}>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#FF4F00" }} />
                  <span>{brochure.brand.location}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 shrink-0" style={{ color: "#FF4F00" }} />
                  <span>{brochure.brand.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 shrink-0" style={{ color: "#FF4F00" }} />
                  <a href={`mailto:${brochure.brand.email}`} className="transition-colors hover:text-white">
                    {brochure.brand.email}
                  </a>
                </div>
              </div>
              <div className="pt-4" style={{ borderTop: "1px solid var(--border-dim)" }}>
                <div className="vd-eyebrow text-[0.55rem] mb-3">Sponsorship Brochure</div>
                <a
                  href={brochure.brand.pitchDeckPdf}
                  download
                  className="vd-btn vd-btn-primary vd-btn-sm inline-flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Pitch Deck
                </a>
              </div>
            </div>

            {/* Recruitment */}
            <div className="vd-card p-8 space-y-5">
              <div>
                <div className="vd-eyebrow text-[0.55rem] mb-1">Join the Team</div>
                <h2 className="vd-heading text-xl">Student Recruitment</h2>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
                Students looking to join our Combustion Vehicle (CV), Electric Vehicle (EV), or Corporate divisions can apply directly via our internal recruitment portal instead of external Google Forms.
              </p>
              <Link
                href="/apply"
                className="vd-btn vd-btn-primary vd-btn-sm inline-flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                Go to Application <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <div className="pt-4" style={{ borderTop: "1px solid var(--border-dim)" }}>
                <p className="font-mono-tech text-[0.6rem] uppercase tracking-wider" style={{ color: "var(--gray-2)" }}>
                  Already a whitelisted member?{" "}
                  <Link href="/login" className="hover:underline transition-colors" style={{ color: "#FF4F00" }}>
                    Sign in to the Team Portal →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
