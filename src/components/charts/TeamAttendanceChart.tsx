"use client";

import { useEffect, useState } from "react";

type Day = { date: string; presentCount: number; totalCount: number };

export default function TeamAttendanceChart({ days }: { days: Day[] }) {
  const [animated, setAnimated] = useState(false);
  const [tooltip, setTooltip] = useState<{ text: string } | null>(null);
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 80); return () => clearTimeout(t); }, []);

  const W = 500, H = 110, barW = 22, gap = 8, labelH = 22;
  const chartH = H - labelH;
  const maxCount = Math.max(...days.map(d => d.totalCount), 1);
  const totalBars = days.length;
  const totalW = totalBars * (barW + gap) - gap;
  const startX = (W - totalW) / 2;

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: W }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ overflow: "visible" }}>
        {days.map((d, i) => {
          const x = startX + i * (barW + gap);
          const maxH = chartH - 10;
          const totalH = animated ? (d.totalCount / maxCount) * maxH : 2;
          const presentH = animated ? (d.presentCount / maxCount) * maxH : 0;
          const absentH = totalH - presentH;
          const delay = i * 25;

          return (
            <g key={d.date}
              onMouseEnter={() => setTooltip({ text: `${new Date(d.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · ${d.presentCount} present / ${d.totalCount - d.presentCount} absent` })}
              onMouseLeave={() => setTooltip(null)}
              style={{ cursor: "default" }}
            >
              {/* Absent (top, dim) */}
              <rect
                x={x} y={chartH - totalH} width={barW} height={absentH}
                rx={0} fill="rgba(10,10,10,0.09)"
                style={{ transition: `height ${0.45}s ease ${delay}ms, y ${0.45}s ease ${delay}ms` }}
              />
              {/* Present (bottom, orange) */}
              <rect
                x={x} y={chartH - presentH} width={barW} height={presentH}
                rx={0} fill="#FF4F00"
                style={{ transition: `height ${0.45}s ease ${delay}ms, y ${0.45}s ease ${delay}ms` }}
              />
              {/* Label */}
              <text
                x={x + barW / 2} y={H - 12}
                textAnchor="middle" fontSize={8.5}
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
          position: "absolute", top: -30, left: "50%", transform: "translateX(-50%)",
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
