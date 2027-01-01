"use client";

import { useEffect, useState } from "react";

type Day = { date: string; present: boolean };

export default function AttendanceBarChart({ days }: { days: Day[] }) {
  const [animated, setAnimated] = useState(false);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 80); return () => clearTimeout(t); }, []);

  const W = 420, H = 100, barW = 18, gap = 8, labelH = 28;
  const chartH = H - labelH;
  const totalBars = days.length;
  const totalW = totalBars * (barW + gap) - gap;
  const startX = (W - totalW) / 2;

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: W }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: "visible" }}>
        {days.map((d, i) => {
          const x = startX + i * (barW + gap);
          const barH = chartH - 8;
          const delay = i * 30;
          const fill = d.present ? "#FF4F00" : "rgba(10,10,10,0.09)";
          const animH = animated ? barH : 2;
          const animY = animated ? 4 : 4 + barH - 2;

          return (
            <g key={d.date}
              onMouseEnter={() => {
                setTooltip({ x: x + barW / 2, y: 0, text: `${d.present ? "Present" : "Absent"} · ${new Date(d.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}` });
              }}
              onMouseLeave={() => setTooltip(null)}
              style={{ cursor: "default" }}
            >
              {/* Bar */}
              <rect
                x={x} y={animY} width={barW} height={animH}
                rx={3} fill={fill}
                style={{ transition: `height ${0.4 + delay * 0.001}s cubic-bezier(0.4,0,0.2,1) ${delay}ms, y ${0.4 + delay * 0.001}s cubic-bezier(0.4,0,0.2,1) ${delay}ms` }}
              />
              {/* Label */}
              <text
                x={x + barW / 2} y={H - 14}
                textAnchor="middle"
                fontSize={8.5}
                fontFamily="var(--font-mono, monospace)"
                fill="#595959"
              >
                <tspan x={x + barW / 2} dy={0}>
                  {new Date(d.date).toLocaleDateString("en-IN", { day: "2-digit" })}
                </tspan>
                {(i === 0 || new Date(d.date).getDate() === 1) && (
                  <tspan x={x + barW / 2} dy={9} fontSize={6.5} fill="#8a867c">
                    {new Date(d.date).toLocaleDateString("en-IN", { month: "short" })}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
      </svg>
      {tooltip && (
        <div style={{
          position: "absolute", top: -32, left: "50%", transform: "translateX(-50%)",
          background: "#1c1c1c", border: "1px solid rgba(255,79,0,0.3)",
          padding: "4px 10px",
          fontFamily: "var(--font-mono, monospace)", fontSize: "0.6rem",
          color: "#fff", whiteSpace: "nowrap", pointerEvents: "none",
          letterSpacing: "0.1em", textTransform: "uppercase",
        }}>
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
