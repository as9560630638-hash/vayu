import Link from "next/link";
import brochure from "@/data/brochure_data.json";
import { Download, Mail, MapPin } from "lucide-react";

export default function PublicFooter() {
  return (
    <footer className="mt-auto" style={{ background: "#080808", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
      {/* Orange racing stripe */}
      <div className="h-[2px] w-full" style={{ background: "linear-gradient(90deg, #FF4F00 0%, rgba(255,79,0,0.4) 60%, transparent 100%)" }} />

      <div className="vd-container py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <img src="/newlogo.png" alt="Vayu Drifters" className="h-9 w-9 object-contain opacity-90" />
              <div>
                <div className="vd-skew-title text-base">
                  VAYU <span className="text-[#FF4F00]">DRIFTERS</span>
                </div>
                <div className="font-mono-tech text-[0.55rem] text-white/40 tracking-[0.25em] uppercase">
                  {brochure.brand.institution}
                </div>
              </div>
            </div>
            <p className="text-sm text-white/50 leading-relaxed mb-5 max-w-xs">
              Collegiate go-kart racing team engineering both Combustion (CV) and Electric (EV) vehicles from design to race track.
            </p>
            <a
              href={brochure.brand.pitchDeckPdf}
              download
              className="vd-btn vd-btn-ghost vd-btn-sm inline-flex items-center gap-1.5"
            >
              <Download className="w-3 h-3" />
              Sponsorship Deck
            </a>
          </div>

          {/* Navigation */}
          <div>
            <div className="vd-eyebrow mb-5">Site</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
              {[
                { label: "Home", href: "/" },
                { label: "Kart Specs", href: "/specs" },
                { label: "Departments", href: "/departments" },
                { label: "Team", href: "/team" },
                { label: "Media Gallery", href: "/media" },
                { label: "Apply to Join", href: "/apply" },
                { label: "Contact", href: "/contact" },
                { label: "Team Portal", href: "/login" },
              ].map(({ label, href }) => (
                <Link
                  key={href}
                  href={href}
                  className="text-sm text-white/50 hover:text-[#FF4F00] transition-colors"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <div className="vd-eyebrow mb-5">Paddock</div>
            <ul className="space-y-3 text-sm text-white/50">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF4F00] shrink-0 mt-0.5" />
                <span>VIT Bhopal University, Kothrikalan, Sehore, MP</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#FF4F00] shrink-0" />
                <a href={`mailto:${brochure.brand.email}`} className="hover:text-white transition-colors">
                  {brochure.brand.email}
                </a>
              </li>
            </ul>
            <div className="flex gap-5 mt-5">
              <a
                href={brochure.brand.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="font-mono-tech text-[0.6rem] uppercase tracking-widest text-white/40 hover:text-[#FF4F00] transition-colors"
              >
                Instagram ↗
              </a>
              <a
                href={brochure.brand.socials.linkedin}
                target="_blank"
                rel="noreferrer"
                className="font-mono-tech text-[0.6rem] uppercase tracking-widest text-white/40 hover:text-[#FF4F00] transition-colors"
              >
                LinkedIn ↗
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <span className="font-mono-tech text-[0.6rem] text-white/30">{brochure.brand.copyright}</span>
          <span className="font-mono-tech text-[0.6rem] text-white/25">Whitelisted Portal · 2-Tier RBAC</span>
        </div>
      </div>
    </footer>
  );
}
