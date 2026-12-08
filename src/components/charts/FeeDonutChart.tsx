"use client";

import { useEffect, useState } from "react";

function fmtAmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }

export default function FeeDonutChart({
  paid, remaining, size = 180,
}: {
  paid: number;
  remaining: number;
  size?: number;
}) {
  const [animated, setAnimated] = useState(false);
  const [hovered, setHovered] = useState<"paid" | "remaining" | null>(null);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 100); return () => clearTimeout(t); }, []);

  const total = paid + remaining;
  const sw = size * 0.13;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const paidPct = total > 0 ? paid / total : 0;
  const paidDash  = animated ? paidPct * circ : 0;
  const remDash   = animated ? (1 - paidPct) * circ : 0;
  const GAP = 3;

  const legend = [
    { key: "paid"      as const, label: "Paid",      color: "#34d399", value: paid      },
    { key: "remaining" as const, label: "Remaining",  color: "#FF4F00", value: remaining },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={sw} />
          {/* Remaining arc (orange) — drawn first, underneath */}
          <circle cx={size / 2} cy={size / 2} r={r}
            fill="none"
            stroke={hovered === "paid" ? "rgba(255,79,0,0.4)" : "#FF4F00"}
            strokeWidth={sw}
            strokeLinecap="butt"
            strokeDasharray={`${Math.max(0, remDash - GAP)} ${circ - Math.max(0, remDash - GAP)}`}
            strokeDashoffset={-(paidDash)}
            style={{ transition: "stroke-dasharray 0.9s cubic-bezier(0.4,0,0.2,1), stroke-dashoffset 0.9s cubic-bezier(0.4,0,0.2,1), stroke 0.2s" }} />
          {/* Paid arc (green) — drawn on top */}
          <circle cx={size / 2} cy={size / 2} r={r}
            fill="none"
            stroke={hovered === "remaining" ? "rgba(52,211,153,0.4)" : "#34d399"}
            strokeWidth={sw}
            strokeLinecap="butt"
            strokeDasharray={`${Math.max(0, paidDash - GAP)} ${circ - Math.max(0, paidDash - GAP)}`}
            style={{ transition: "stroke-dasharray 0.9s cubic-bezier(0.4,0,0.2,1), stroke 0.2s" }} />
        </svg>
        {/* Center text */}
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", gap: 2,
        }}>
          <span style={{
            fontFamily: "var(--font-display, sans-serif)",
            fontSize: size * 0.13, fontWeight: 900,
            color: "#fff", lineHeight: 1, letterSpacing: "-0.02em",
          }}>
            {fmtAmt(total)}
          </span>
          <span style={{
            fontFamily: "var(--font-mono, monospace)",
            fontSize: size * 0.07, fontWeight: 600,
            letterSpacing: "0.18em", textTransform: "uppercase",
            color: "var(--gray-2, #666)",
          }}>
            Total Fee
          </span>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: 20 }}>
        {legend.map(({ key, label, color, value }) => (
          <div key={key}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "default" }}
            onMouseEnter={() => setHovered(key)}
            onMouseLeave={() => setHovered(null)}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: color, display: "block" }} />
              <span style={{
                fontFamily: "var(--font-mono, monospace)",
                fontSize: "0.6rem", fontWeight: 600,
                letterSpacing: "0.14em", textTransform: "uppercase",
                color: "var(--gray-2, #666)",
              }}>{label}</span>
            </div>
            <span style={{
              fontFamily: "var(--font-mono, monospace)",
              fontSize: "0.75rem", fontWeight: 700, color,
            }}>{fmtAmt(value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
