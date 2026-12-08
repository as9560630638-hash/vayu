"use client";

import { useEffect, useState } from "react";

export default function ProgressRing({
  value, label, size = 80, color = "#FF4F00",
}: {
  value: number;
  label: string;
  size?: number;
  color?: string;
}) {
  const [animated, setAnimated] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 80); return () => clearTimeout(t); }, []);

  const sw = Math.max(5, size * 0.1);
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  const dash = animated ? (pct / 100) * circ : 0;
  const fontSize = size * 0.19;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={sw} />
          <circle cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke={color} strokeWidth={sw}
            strokeLinecap="round"
            strokeOpacity={pct > 0 ? 1 : 0}
            strokeDasharray={`${dash} ${circ - dash}`}
            style={{ transition: "stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)" }} />
        </svg>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <span style={{
            fontFamily: "var(--font-mono, monospace)",
            fontSize, fontWeight: 700,
            color: pct >= 100 ? "#34d399" : color,
            lineHeight: 1,
          }}>
            {Math.round(pct)}%
          </span>
        </div>
      </div>
      <span style={{
        fontFamily: "var(--font-mono, monospace)",
        fontSize: size * 0.12,
        fontWeight: 600,
        letterSpacing: "0.15em",
        textTransform: "uppercase",
        color: "var(--gray-2, #666)",
      }}>
        {label}
      </span>
    </div>
  );
}
