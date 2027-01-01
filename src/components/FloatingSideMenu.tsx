"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import {
  Home, Gauge, Users, Building2, Image as ImageIcon, Send, Mail, Trophy,
} from "lucide-react";

const CLOSE_DELAY_MS = 220;

type Item = {
  label: string;
  icon: typeof Home;
  href: string;
  routeHref: string;
  matchPath?: string;
  group: number;
};

const ITEMS: Item[] = [
  { label: "Home",         icon: Home,       href: "#hero",         routeHref: "/",              matchPath: "/",            group: 1 },
  { label: "Specs",        icon: Gauge,      href: "/specs",        routeHref: "/specs",         matchPath: "/specs",       group: 1 },
  { label: "Departments",  icon: Building2,  href: "/departments",  routeHref: "/departments",   matchPath: "/departments", group: 1 },
  { label: "Team",         icon: Users,      href: "/team",         routeHref: "/team",          matchPath: "/team",        group: 2 },
  { label: "Achievements", icon: Trophy,     href: "#achievements", routeHref: "/#achievements", group: 2 },
  { label: "Gallery",      icon: ImageIcon,  href: "/media",        routeHref: "/media",         matchPath: "/media",       group: 2 },
  { label: "Apply",        icon: Send,       href: "/apply",        routeHref: "/apply",         matchPath: "/apply",       group: 3 },
  { label: "Contact",      icon: Mail,       href: "/contact",      routeHref: "/contact",       matchPath: "/contact",     group: 3 },
];

export default function FloatingSideMenu() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [active, setActive] = useState<number | null>(null);
  const expanded = active !== null;
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => setActive(null), CLOSE_DELAY_MS);
  };
  const setItemActive = (i: number) => {
    cancelClose();
    setActive(i);
  };

  const handleAnchorClick = (e: React.MouseEvent, href: string) => {
    if (!isHome || !href.startsWith("#")) return;
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside
      className="fixed left-5 top-1/2 -translate-y-1/2 z-40 hidden md:block"
      aria-label="Brochure navigation"
      /* Extended hit area — invisible padding around the pill and labels so the
         menu doesn't collapse if the cursor dips through the gap between the
         pill and the floating label. Negative margin keeps visual position. */
      style={{
        padding: "16px 220px 16px 12px",
        margin: "-16px -220px -16px -12px",
      }}
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
    >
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
          const isHovered = active === i;
          const isCurrent = !isHome && item.matchPath === pathname;
          const isHighlighted = isHovered || isCurrent;
          const resolvedHref = isHome ? item.href : item.routeHref;
          const needsSeparator = i > 0 && item.group !== ITEMS[i - 1].group;
          return (
            <div
              key={item.label}
              className="relative w-full"
              onMouseEnter={() => setItemActive(i)}
            >
              {needsSeparator && (
                <div
                  className="mx-auto my-1.5"
                  style={{ width: 14, height: 1, background: "rgba(10,10,10,0.08)" }}
                />
              )}
              <Link
                href={resolvedHref}
                onClick={(e) => handleAnchorClick(e, item.href)}
                aria-label={item.label}
                className="flex items-center justify-center mx-auto transition-colors"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 999,
                  background: isHighlighted ? "rgba(255,79,0,0.14)" : "transparent",
                  color: isHighlighted ? "var(--orange)" : "var(--ink-soft)",
                }}
              >
                <Icon
                  strokeWidth={isHighlighted ? 2 : 1.8}
                  style={{ width: 17, height: 17 }}
                />
              </Link>

              {/* Floating label — ALL labels show when any item is active */}
              <Link
                href={resolvedHref}
                onClick={(e) => handleAnchorClick(e, item.href)}
                onMouseEnter={() => setItemActive(i)}
                className="absolute whitespace-nowrap font-medium text-[0.76rem] px-3 py-1.5 rounded-full"
                style={{
                  left: "calc(100% + 12px)",
                  top: "50%",
                  transform: expanded
                    ? "translate(0, -50%) scale(1)"
                    : "translate(-8px, -50%) scale(0.94)",
                  opacity: expanded ? 1 : 0,
                  pointerEvents: expanded ? "auto" : "none",
                  background: isHighlighted ? "var(--orange)" : "var(--ink)",
                  color: "#fff",
                  boxShadow: isHighlighted
                    ? "0 4px 18px rgba(255,79,0,0.35)"
                    : "0 3px 10px rgba(10,10,10,0.15)",
                  transition:
                    "opacity 0.22s ease, transform 0.26s cubic-bezier(0.16,1,0.3,1), background 0.18s ease, box-shadow 0.18s ease",
                  transitionDelay: expanded ? `${i * 20}ms` : "0ms",
                }}
              >
                {item.label}
                <span
                  style={{
                    position: "absolute",
                    left: -3,
                    top: "50%",
                    transform: "translateY(-50%) rotate(45deg)",
                    width: 8,
                    height: 8,
                    background: isHighlighted ? "var(--orange)" : "var(--ink)",
                    borderRadius: 1,
                    transition: "background 0.18s ease",
                  }}
                />
              </Link>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
