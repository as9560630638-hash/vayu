"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Lock, Menu, UserPlus, X } from "lucide-react";

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "Specs", href: "/specs" },
  { name: "Departments", href: "/departments" },
  { name: "Team", href: "/team" },
  { name: "Media", href: "/media" },
  { name: "Contact", href: "/contact" },
];

export default function PublicNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-black/90 backdrop-blur-md"
      style={{ borderBottom: "1px solid rgba(255,255,255,0.07)", boxShadow: "0 1px 0 0 rgba(255,79,0,0.1)" }}>
      <div className="vd-container">
        <div className="flex items-center justify-between h-[68px]">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <img
              src="/newlogo.png"
              alt="Vayu Drifters"
              className="h-10 w-10 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <div className="leading-none">
              <div className="vd-skew-title text-[1.05rem] tracking-widest text-white">
                VAYU <span className="text-[#FF4F00]">DRIFTERS</span>
              </div>
              <div className="font-mono-tech text-[0.55rem] tracking-[0.3em] text-white/40 uppercase mt-0.5">
                VIT Bhopal Motorsport
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map(({ name, href }) => (
              <Link
                key={href}
                href={href}
                className="vd-nav-link"
                data-active={pathname === href ? "true" : "false"}
              >
                {name}
              </Link>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-2.5">
            <Link
              href="/apply"
              className="vd-btn vd-btn-ghost vd-btn-sm flex items-center gap-1.5"
            >
              <UserPlus className="w-3 h-3" />
              Apply
            </Link>
            <Link
              href="/login"
              className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-1.5"
            >
              <Lock className="w-3 h-3" />
              Team Login
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2 text-white/70 hover:text-[#FF4F00] transition-colors"
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div
          className="md:hidden border-t px-4 py-5 space-y-1"
          style={{ borderColor: "rgba(255,255,255,0.07)", background: "#0a0a0a" }}
        >
          {NAV_LINKS.map(({ name, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`block py-2.5 px-3 font-mono-tech text-[0.65rem] uppercase tracking-widest transition-colors ${
                pathname === href
                  ? "text-[#FF4F00] bg-[#FF4F00]/05"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {name}
            </Link>
          ))}
          <div className="pt-4 grid grid-cols-2 gap-2 border-t" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
            <Link
              href="/apply"
              onClick={() => setOpen(false)}
              className="vd-btn vd-btn-ghost vd-btn-sm text-center justify-center"
            >
              Apply Now
            </Link>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="vd-btn vd-btn-primary vd-btn-sm text-center justify-center"
            >
              Team Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
