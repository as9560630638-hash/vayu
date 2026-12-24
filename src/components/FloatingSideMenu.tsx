"use client";

import { useState } from "react";
import {
  Home, Gauge, Users, Building2, Image as ImageIcon, Send, Mail, Trophy,
} from "lucide-react";

type Item = {
  label: string;
  icon: typeof Home;
  href: string;
  group: number;
};

const ITEMS: Item[] = [
  { label: "Home",         icon: Home,       href: "#hero",         group: 1 },
  { label: "Specs",        icon: Gauge,      href: "#specs",        group: 1 },
  { label: "Departments",  icon: Building2,  href: "#departments",  group: 1 },
  { label: "Team",         icon: Users,      href: "#team",         group: 2 },
  { label: "Achievements", icon: Trophy,     href: "#achievements", group: 2 },
  { label: "Gallery",      icon: ImageIcon,  href: "#media",        group: 2 },
  { label: "Apply",        icon: Send,       href: "/apply",        group: 3 },
  { label: "Contact",      icon: Mail,       href: "/contact",      group: 3 },
];

export default function FloatingSideMenu() {
  const [hovered, setHovered] = useState<number | null>(null);

  const handleClick = (e: React.MouseEvent, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside
      className="fixed left-5 top-1/2 -translate-y-1/2 z-40 hidden md:block pointer-events-auto"
      aria-label="Brochure navigation"
      onMouseLeave={() => setHovered(null)}
    >
      {/* Pill — FIXED width so it never balloons out */}
      <nav
        className="flex flex-col items-center gap-0.5 py-2"
        style={{
          width: 44,
          background: "linear-gradient(180deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.62) 100%)",
          backdropFilter: "blur(28px) saturate(1.8)",
          WebkitBackdropFilter: "blur(28px) saturate(1.8)",
          border: "1px solid rgba(255,255,255,0.9)",
          borderRadius: "999px",
          boxShadow:
            "0 1px 0 rgba(255,255,255,1) inset," +
            "0 2px 8px rgba(10,10,10,0.04)," +
            "0 10px 32px rgba(10,10,10,0.08)",
        }}
      >
        {ITEMS.map((item, i) => {
          const Icon = item.icon;
          const isHover = hovered === i;
          const isAnotherHover = hovered !== null && hovered !== i;
          const needsSeparator =
            i > 0 && item.group !== ITEMS[i - 1].group;
          return (
            <div key={item.label} className="relative" style={{ width: "100%" }}>
              {needsSeparator && (
                <div
                  className="mx-auto my-1.5"
                  style={{ width: 14, height: 1, background: "rgba(10,10,10,0.08)" }}
                />
              )}
              <a
                href={item.href}
                onClick={(e) => handleClick(e, item.href)}
                onMouseEnter={() => setHovered(i)}
                aria-label={item.label}
                className="flex items-center justify-center mx-auto transition-colors"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 999,
                  background: isHover ? "rgba(255,79,0,0.12)" : "transparent",
                  color: isHover
                    ? "var(--orange)"
                    : isAnotherHover
                      ? "rgba(10,10,10,0.28)"
                      : "var(--ink-soft)",
                }}
              >
                <Icon strokeWidth={1.8} style={{ width: 17, height: 17 }} />
              </a>

              {/* Floating label — absolute to the RIGHT of the pill, not inside */}
              <span
                className="absolute whitespace-nowrap font-medium text-[0.76rem] px-3 py-1.5 rounded-full pointer-events-none"
                style={{
                  left: "calc(100% + 10px)",
                  top: "50%",
                  transform: isHover
                    ? "translate(0, -50%) scale(1)"
                    : "translate(-6px, -50%) scale(0.96)",
                  opacity: isHover ? 1 : 0,
                  background: "var(--ink)",
                  color: "#fff",
                  boxShadow: "0 4px 14px rgba(10,10,10,0.18)",
                  transition:
                    "opacity 0.18s ease, transform 0.22s cubic-bezier(0.16,1,0.3,1)",
                }}
              >
                {item.label}
                {/* small arrow tip */}
                <span
                  style={{
                    position: "absolute",
                    left: -4,
                    top: "50%",
                    transform: "translateY(-50%) rotate(45deg)",
                    width: 8,
                    height: 8,
                    background: "var(--ink)",
                    borderRadius: 1,
                  }}
                />
              </span>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
