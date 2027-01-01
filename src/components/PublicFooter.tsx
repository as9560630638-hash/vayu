import Link from "next/link";
import brochure from "@/data/brochure_data.json";

const FOOTER_LINKS = [
  { label: "Home",        href: "/"            },
  { label: "Specs",       href: "/specs"       },
  { label: "Departments", href: "/departments" },
  { label: "Team",        href: "/team"        },
  { label: "Media",       href: "/media"       },
  { label: "Apply",       href: "/apply"       },
  { label: "Contact",     href: "/contact"     },
  { label: "Portal",      href: "/login"       },
];

export default function PublicFooter() {
  return (
    <footer
      className="mt-auto px-4 md:pl-22 md:pr-10"
      style={{
        background: "var(--bg-tint)",
        borderTop: "1px solid var(--line)",
        color: "var(--ink)",
      }}
    >
      <div className="vd-container py-9">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3 w-fit group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/newlogo.png"
              alt="Vayu Drifters"
              className="h-7 w-7 object-contain"
            />
            <div className="flex items-baseline gap-2">
              <span
                className="font-display font-black text-sm tracking-wide uppercase"
                style={{ color: "var(--ink)" }}
              >
                VAYU <span style={{ color: "var(--orange)" }}>DRIFTERS</span>
              </span>
              <span
                className="font-mono-tech text-[10px] uppercase tracking-[0.18em] hidden sm:inline"
                style={{ color: "var(--ink-mute-2)" }}
              >
                · VIT Bhopal
              </span>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {FOOTER_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="text-xs font-medium transition-colors hover:text-[#FF4F00]"
                style={{ color: "var(--ink-muted)" }}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div
          className="mt-6 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono-tech text-[10.5px] uppercase tracking-[0.12em]"
          style={{
            borderTop: "1px solid var(--line-soft)",
            color: "var(--ink-mute-2)",
          }}
        >
          <span>{brochure.brand.copyright}</span>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <a
              href={`mailto:${brochure.brand.email}`}
              className="transition-colors hover:text-[#FF4F00] normal-case tracking-normal font-sans text-xs"
              style={{ color: "var(--ink-muted)" }}
            >
              {brochure.brand.email}
            </a>
            <a
              href={brochure.brand.socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[#FF4F00]"
            >
              Instagram ↗
            </a>
            <a
              href={brochure.brand.socials.linkedin}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[#FF4F00]"
            >
              LinkedIn ↗
            </a>
            <a
              href={brochure.brand.pitchDeckPdf}
              download
              className="transition-colors hover:text-[#FF4F00]"
              style={{ color: "var(--orange)" }}
            >
              Pitch Deck ↓
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
