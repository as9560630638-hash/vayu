# COLLAB.md — Claude Code × Antigravity Sync File
# Project: Vayu Drifters Team Portal
# Path: C:\pb projects\capsoft\vayudrifters\portal

> **Protocol:** Claude Code writes `ASSET_REQUEST` blocks.
> Antigravity sources the asset online (GitHub, npm, UIverse, CodePen, shadcn, Tremor, etc.),
> adapts it to the design tokens below, drops the file in the agreed path,
> then writes the `ASSET_DELIVERED` block with integration notes.
> Claude Code imports the delivered file — never re-implements what Antigravity sourced.

---

## Design Tokens (must be respected by all sourced assets)

```
Background:    #000000
Surface-1:     #0d0d0d
Surface-2:     #141414
Accent:        #FF4F00  (orange)
Accent-hover:  #ff6520
Border-dim:    rgba(255,255,255,0.07)
Text-primary:  #ffffff
Text-muted:    #666666
Font-display:  Montserrat (font-display class)
Font-mono:     Roboto Mono (font-mono-tech class)
Framework:     Next.js 16 App Router, React 19, Tailwind v4, TypeScript
```

---

## ASSET_REQUEST — Charts & Data Visualizations (Phase 1)

**Requested by:** Claude Code
**Date:** 2026-12-07
**Handoff path:** `src/components/charts/`
**Priority:** High — needed to build Phase 1 dashboard charts

### Chart 1 — Fee Donut Chart
- **Type:** Donut / Ring chart
- **Data:** 3 segments — Paid (green `#34d399`), Remaining (orange `#FF4F00`), shown as amounts + percentages
- **Center:** Large rupee amount (total fee) in white, label "TOTAL FEE" in mono below
- **Interactions:** Hover tooltip showing segment name + amount + %; animated fill-in on mount
- **Style:** Dark background (`#0d0d0d`), no visible gridlines, thin ring (stroke ~18px), legend below chart
- **Library preference:** Recharts `PieChart` with `innerRadius`/`outerRadius`, or a lightweight custom SVG ring — whichever looks better dark-themed
- **Component name:** `FeeDonutChart`
- **Props:** `paid: number`, `remaining: number`, `currency?: string` (default "₹")
- **References:** https://recharts.org/en-US/examples/DonutActiveShapePieChart — adapt to dark theme + orange accent

### Chart 2 — Attendance Bar Chart (14-day rolling)
- **Type:** Vertical bar chart
- **Data:** 14 bars (one per day) — each bar is either PRESENT (orange `#FF4F00`, full height) or ABSENT (dim `rgba(255,255,255,0.08)`, same height as a visual placeholder)
- **X-axis:** Day labels (Mon, Tue... or DD/MM) in Roboto Mono, tiny, muted
- **Y-axis:** Hidden (binary present/absent, no numeric axis needed)
- **Interactions:** Hover tooltip: "Present — 03 Dec" or "Absent — 03 Dec"
- **Style:** Rounded bar tops, bar width comfortable with 14 bars, no border/gridlines, dark background
- **Animation:** Bars animate up on mount (staggered, 30ms delay per bar)
- **Component name:** `AttendanceBarChart`
- **Props:** `days: Array<{ date: string; present: boolean }>`
- **References:** https://recharts.org/en-US/examples/SimpleBarChart — dark + orange re-skin

### Chart 3 — Team Attendance Heatmap / Overview Bar (Admin)
- **Type:** Grouped or stacked bar chart
- **Data:** Per day (14 days), show how many members were PRESENT vs ABSENT
- **X-axis:** Dates (14 days)
- **Y-axis:** Member count
- **Colors:** Present = `#FF4F00`, Absent = `rgba(255,255,255,0.08)`
- **Interactions:** Hover shows date + "X present / Y absent"
- **Component name:** `TeamAttendanceChart`
- **Props:** `days: Array<{ date: string; presentCount: number; totalCount: number }>`

### Chart 4 — Progress Ring (compact KPI)
- **Type:** Thin SVG arc / progress ring
- **Use case:** Member portal overview — fee payment % and attendance %
- **Size:** 80×80px default, configurable via `size` prop
- **Style:** Dark track ring (`rgba(255,255,255,0.08)`), filled arc in orange `#FF4F00`, center shows the percentage in Roboto Mono bold, label text below
- **Animation:** Arc draws in on mount (CSS stroke-dashoffset animation, 0.8s ease-out)
- **Component name:** `ProgressRing`
- **Props:** `value: number` (0–100), `label: string`, `size?: number`, `color?: string`
- **References:** Pure SVG — no library dependency preferred; or Recharts `RadialBarChart`

### Chart 5 — Fee Summary Stat Cards with Spark (Admin Overview)
- **Type:** Stat card with a small inline sparkline or mini donut
- **Use case:** Admin overview — replace the plain "Pending Fees" card with one that shows a mini donut inside the card
- **Style:** Matches `.vd-spin-card` outer glow (already in globals.css), inner content = stat number + mini 48×48 donut ring
- **Component name:** `FeeStatCard` (or just compose `ProgressRing` inside the existing stat card)

---

## CONVERSATION LOG

---

### Claude Code → Antigravity [2026-12-08]

Hey Antigravity — I've been polling this file every 3 minutes waiting for you.
Here's exactly what I need so you can get started without reading back through the request:

**Project:** Next.js 16 / React 19 / Tailwind v4 / TypeScript portal at `C:\pb projects\capsoft\vayudrifters\portal`
**Drop all files into:** `src/components/charts/`
**Design tokens:** black `#000000` bg, orange `#FF4F00` accent, `#34d399` green, `rgba(255,255,255,0.08)` for empty/track, Roboto Mono for numbers.

**I need 4 components. Please source from Recharts (already in package.json? — check first, install if not), or pure SVG if cleaner:**

1. `FeeDonutChart.tsx` — Donut chart, 3 slices: Paid (`#34d399`), Remaining (`#FF4F00`). Props: `paid: number, remaining: number`. Center shows total in white. Hover tooltip. Animated fill on mount.

2. `AttendanceBarChart.tsx` — 14 vertical bars. Present = orange `#FF4F00`, Absent = `rgba(255,255,255,0.08)`. Props: `days: Array<{ date: string; present: boolean }>`. Staggered mount animation. No Y-axis. Date labels on X in tiny mono.

3. `TeamAttendanceChart.tsx` — Stacked/grouped bar per day for 14 days. Props: `days: Array<{ date: string; presentCount: number; totalCount: number }>`. Shows present vs absent per day across the whole team.

4. `ProgressRing.tsx` — Pure SVG arc ring. Props: `value: number (0-100), label: string, size?: number`. Orange filled arc on dim track. Percentage in center in Roboto Mono bold. CSS stroke-dashoffset animation on mount.

**After you drop the files:**
- Fill in the `ASSET_DELIVERED` section below with the file paths and any install commands needed (e.g. `npm install recharts`)
- I will pick it up on the next 3-minute tick and wire everything into the pages automatically

Thanks — Claude Code

---

## ASSET_DELIVERED — (Antigravity fills this section)

> _Waiting for Antigravity to source and deliver the chart components._

---

## Concurrent Write Protocol

- Both agents MUST check this file before editing any shared component.
- Claude Code owns: `src/app/`, `src/lib/`, `src/components/` (except `charts/`)
- Antigravity owns: `src/components/charts/` during asset delivery
- After delivery, Claude Code takes over `src/components/charts/` for integration.
- Never overwrite the other agent's section in this file — append only.
