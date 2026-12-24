"use client";

import { useState } from "react";
import {
  Home, Gauge, Users, Building2, Image as ImageIcon, Send, Mail, Trophy,
} from "lucide-react";

type Item = {
  label: string;
  icon: typeof Home;
  href: string;
  group?: number;  // for separators
};

const ITEMS: Item[] = [
  { label: "Home",         icon: Home,       href: "#hero",        group: 1 },
  { label: "Specs",        icon: Gauge,      href: "#specs",       group: 1 },
  { label: "Departments",  icon: Building2,  href: "#departments", group: 1 },
  { label: "Team",         icon: Users,      href: "#team",        group: 2 },
  { label: "Achievements", icon: Trophy,     href: "#achievements",group: 2 },
  { label: "Gallery",      icon: ImageIcon,  href: "#media",       group: 2 },
  { label: "Apply",        icon: Send,       href: "/apply",       group: 3 },
  { label: "Contact",      icon: Mail,       href: "/contact",     group: 3 },
];

export default function FloatingSideMenu() {
  const [hovered, setHovered] = useState<number | null>(null);

  const handleClick = (e: React.MouseEvent, href: string) => {
    if (!href.startsWith("#")) return; // external — let default navigation handle
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside
      className="fixed left-5 top-1/2 -translate-y-1/2 z-40 hidden md:block pointer-events-auto"
      aria-label="Brochure navigation"
    >
      <nav
        className="flex flex-col items-start gap-1 p-1.5"
        style={{
          background: "linear-gradient(180deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.58) 100%)",
          backdropFilter: "blur(28px) saturate(1.8) brightness(1.04)",
          WebkitBackdropFilter: "blur(28px) saturate(1.8) brightness(1.04)",
          border: "1px solid rgba(255,255,255,0.9)",
          borderRadius: "999px",
          boxShadow:
            "0 1px 0 rgba(255,255,255,1) inset," +
            "0 0 24px rgba(255,255,255,0.35)," +
            "0 10px 32px rgba(10,10,10,0.08)",
        }}
        onMouseLeave={() => setHovered(null)}
      >
        {ITEMS.map((item, i) => {
          const Icon = item.icon;
          const isHover = hovered === i;
          const isAnotherHover = hovered !== null && hovered !== i;
          const needsSeparator =
            i > 0 && ITEMS[i - 1].group !== undefined && item.group !== ITEMS[i - 1].group;
          return (
            <div key={item.label} className="w-full">
              {needsSeparator && (
                <div
                  className="w-4 h-px mx-auto my-1"
                  style={{ background: "rgba(10,10,10,0.08)" }}
                />
              )}
              <a
                href={item.href}
                onClick={(e) => handleClick(e, item.href)}
                onMouseEnter={() => setHovered(i)}
                aria-label={item.label}
                className="flex items-center gap-2 overflow-hidden"
                style={{
                  padding: "8px 10px",
                  borderRadius: "999px",
                  background: isHover
                    ? "rgba(255,79,0,0.1)"
                    : "transparent",
                  color: isHover
                    ? "var(--orange)"
                    : isAnotherHover
                      ? "rgba(10,10,10,0.3)"
                      : "var(--ink-soft)",
                  width: isHover ? "180px" : "36px",
                  transition:
                    "width 0.32s cubic-bezier(0.16,1,0.3,1)," +
                    "background 0.2s ease," +
                    "color 0.2s ease",
                  willChange: "width, background, color",
                }}
              >
                <Icon
                  className="shrink-0"
                  style={{
                    width: 18,
                    height: 18,
                    strokeWidth: 1.75,
                  }}
                />
                <span
                  className="text-[0.78rem] font-medium whitespace-nowrap"
                  style={{
                    opacity: isHover ? 1 : 0,
                    transform: isHover ? "translateX(0)" : "translateX(-4px)",
                    transition: isHover
                      ? "opacity 0.24s ease 0.08s, transform 0.26s cubic-bezier(0.16,1,0.3,1) 0.08s"
                      : "opacity 0.1s ease, transform 0.1s ease",
                    pointerEvents: isHover ? "auto" : "none",
                  }}
                >
                  {item.label}
                </span>
              </a>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
