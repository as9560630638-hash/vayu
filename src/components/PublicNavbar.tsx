"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Lock, Menu, Plus, UserPlus, X } from "lucide-react";

const NAV_LINKS = [
  { name: "Home",        href: "/" },
  { name: "Specs",       href: "/specs" },
  { name: "Departments", href: "/departments" },
  { name: "Team",        href: "/team" },
  { name: "Media",       href: "/media" },
  { name: "Contact",     href: "/contact" },
];

export default function PublicNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-50"
      style={{
        background: "rgba(239,237,230,0.82)",
        backdropFilter: "blur(14px) saturate(1.6)",
        WebkitBackdropFilter: "blur(14px) saturate(1.6)",
        borderBottom: "1px solid rgba(10,10,10,0.05)",
      }}
    >
      <div className="vd-container">
        <div className="flex items-center justify-between h-[68px] gap-4">

          {/* ── Logo (left) ────────────────────────────────── */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/newlogo.png"
              alt="Vayu Drifters"
              className="h-7 w-7 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <span
              className="font-sans text-[0.98rem] font-medium hidden sm:inline"
              style={{ color: "var(--ink)", letterSpacing: "-0.01em" }}
            >
              Vayu Drifters
            </span>
          </Link>

          {/* ── Centered pill nav (desktop) ────────────────── */}
          <nav
            className="hidden md:flex items-center gap-1 px-1.5 py-1.5 rounded-full"
            style={{
              background: "var(--ink)",
              boxShadow: "0 4px 16px rgba(10,10,10,0.14), 0 1px 0 rgba(255,255,255,0.08) inset",
            }}
          >
            {/* Primary — orange "+ Join Team" */}
            <Link
              href="/apply"
              className="flex items-center gap-1.5 rounded-full px-4 py-2 transition-transform active:scale-95"
              style={{
                background: "var(--orange)",
                color: "#fff",
                fontSize: "0.82rem",
                fontWeight: 600,
                letterSpacing: "-0.005em",
                boxShadow: "0 2px 8px rgba(255,79,0,0.35)",
              }}
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              Join Team
            </Link>
            {/* Secondary — ghost dark pill */}
            <Link
              href="/specs"
              className="flex items-center gap-1.5 rounded-full px-4 py-2 transition-colors"
              style={{
                color: "rgba(255,255,255,0.78)",
                fontSize: "0.82rem",
                fontWeight: 500,
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "#fff")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.78)")}
            >
              <span className="w-1 h-1 rounded-full" style={{ background: "var(--orange)" }} />
              Explore Specs
            </Link>
          </nav>

          {/* ── Right: Contact pill + Portal (desktop) ──────── */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Link
              href="/contact"
              className="flex items-center gap-2 px-4 py-2 rounded-full transition-all"
              style={{
                background: "var(--surface)",
                border: "1px solid var(--line-strong)",
                color: "var(--ink)",
                fontSize: "0.82rem",
                fontWeight: 500,
                boxShadow: "0 2px 6px rgba(10,10,10,0.04)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLAnchorElement;
                el.style.borderColor = "var(--ink)";
                el.style.boxShadow = "0 4px 12px rgba(10,10,10,0.08)";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLAnchorElement;
                el.style.borderColor = "var(--line-strong)";
                el.style.boxShadow = "0 2px 6px rgba(10,10,10,0.04)";
              }}
            >
              <span className="vd-pixel-mark" />
              Drop Us a Line
            </Link>
            <Link
              href="/login"
              aria-label="Team Portal"
              className="flex items-center justify-center rounded-full transition-colors"
              style={{
                width: 38, height: 38,
                background: "var(--surface)",
                border: "1px solid var(--line-strong)",
                color: "var(--ink)",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLAnchorElement;
                el.style.background  = "var(--orange)";
                el.style.borderColor = "var(--orange)";
                el.style.color       = "#fff";
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLAnchorElement;
                el.style.background  = "var(--surface)";
                el.style.borderColor = "var(--line-strong)";
                el.style.color       = "var(--ink)";
              }}
            >
              <Lock className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* ── Mobile hamburger ─────────────────────────── */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden flex items-center justify-center rounded-full transition-colors"
            style={{
              width: 40, height: 40,
              background: open ? "var(--ink)" : "var(--surface)",
              border: "1px solid var(--line-strong)",
              color: open ? "#fff" : "var(--ink)",
            }}
            aria-label="Toggle Menu"
          >
            {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ── Mobile menu sheet ──────────────────────────── */}
      {open && (
        <div
          className="md:hidden px-4 py-4 space-y-1"
          style={{
            borderTop: "1px solid rgba(10,10,10,0.06)",
            background: "rgba(239,237,230,0.96)",
            backdropFilter: "blur(20px)",
          }}
        >
          {NAV_LINKS.map(({ name, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-colors"
              style={{
                background: pathname === href ? "var(--orange-soft)" : "transparent",
                color: pathname === href ? "var(--orange)" : "var(--ink-muted)",
                border: pathname === href ? "1px solid var(--orange-mid)" : "1px solid transparent",
              }}
            >
              {name}
            </Link>
          ))}
          <div
            className="pt-3 mt-2 grid grid-cols-2 gap-2"
            style={{ borderTop: "1px solid rgba(10,10,10,0.06)" }}
          >
            <Link
              href="/apply"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5"
              style={{
                background: "var(--orange)",
                color: "#fff",
                fontSize: "0.82rem",
                fontWeight: 600,
                boxShadow: "0 2px 8px rgba(255,79,0,0.28)",
              }}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Join Team
            </Link>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5"
              style={{
                background: "var(--surface)",
                border: "1px solid var(--line-strong)",
                color: "var(--ink)",
                fontSize: "0.82rem",
                fontWeight: 500,
              }}
            >
              <Lock className="w-3.5 h-3.5" />
              Team Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
