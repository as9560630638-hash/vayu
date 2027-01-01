"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Cog, Disc, Layers, Wrench } from "lucide-react";

type SubsystemSpecRow = {
  label: string;
  value: string;
};

type SubsystemItem = {
  id: string;
  code: string;
  tabLabel: string;
  title: string;
  deptHref: string;
  deptLabel: string;
  image: string;
  imageAlt: string;
  calloutValue: string;
  calloutLabel: string;
  summary: string;
  rows: SubsystemSpecRow[];
};

const SUBSYSTEMS: SubsystemItem[] = [
  {
    id: "powertrain",
    code: "01",
    tabLabel: "Powertrain",
    title: "165cc / 163.2cc 4-Stroke Drivetrain",
    deptHref: "/departments?dept=powertrain",
    deptLabel: "Powertrain Division",
    image: "/departments/components/powertrain_engine.png",
    imageAlt: "Hero Xtreme 160R 4V powertrain with TIG-welded titanium header",
    calloutValue: "30 HP",
    calloutLabel: "Peak Tuned @ 12,000 RPM · 16.9 PS Stock",
    summary:
      "Built around the air-oil cooled Hero Xtreme 160R 4-valve block paired with a custom TIG-welded titanium header, short-ratio 12:72 chain drive, and 5-speed sequential shifting.",
    rows: [
      { label: "Engine Architecture", value: "165cc / 163.2cc 4-Stroke 4V" },
      { label: "Base Platform", value: "Hero Xtreme 160R 4V" },
      { label: "Race Peak Calibration", value: "30 HP @ 12,000 RPM" },
      { label: "Stock Rated Output", value: "16.9 PS @ 8,500 RPM · 14.6 Nm" },
      { label: "Final Drive Ratio", value: "Chain Drive — 12:72 Sprockets" },
      { label: "Transmission & Top Speed", value: "5-Speed Manual · 120 km/h (4.2s 0–100)" },
    ],
  },
  {
    id: "braking",
    code: "02",
    tabLabel: "Braking",
    title: "180 mm Hydraulic Disc System",
    deptHref: "/departments?dept=brakes",
    deptLabel: "Brakes Division",
    image: "/departments/components/brakes_180mm.png",
    imageAlt: "180 mm custom SS304 slotted brake rotor with radial caliper and braided line",
    calloutValue: "3.0 M",
    calloutLabel: "Full-Lock Stopping Distance @ 80 km/h",
    summary:
      "Custom laser-cut SS304 vented rotor paired with dual-circuit 0.7\" master cylinder hydraulics and Teflon-core stainless braided lines for zero brake fade under scrutineering lock.",
    rows: [
      { label: "Rear Rotor", value: "180 mm Custom SS304 Disc" },
      { label: "Stopping Distance", value: "3 meters @ 80 km/h" },
      { label: "Hydraulic Lines", value: "Stainless Steel Braided" },
      { label: "Master Cylinder", value: "Dual Circuit 0.7\" Bore" },
      { label: "Hardware", value: "Anodized Banjo + Billet Carrier" },
    ],
  },
  {
    id: "chassis",
    code: "03",
    tabLabel: "Chassis",
    title: "Chromoly Tubular Spaceframe",
    deptHref: "/departments?dept=manufacturing",
    deptLabel: "Manufacturing & Rollcage",
    image: "/departments/components/chassis_rollcage.png",
    imageAlt: "TIG-welded 4130 Chromoly tubular kart frame with integrated steering column",
    calloutValue: "85 KG",
    calloutLabel: "Dry Frame & Rolling Architecture",
    summary:
      "Jig-welded Chromoly steel tubing spaceframe tuned for predictable torsional compliance across high-G cornering, integrated with 6061-T6 CNC aluminum mounting lugs.",
    rows: [
      { label: "Frame Material", value: "Chromoly Steel Tubular" },
      { label: "Rolling Dry Weight", value: "85 kg Target" },
      { label: "Wheelbase", value: "1050 mm" },
      { label: "Torsional Rigidity", value: "Optimized Flex Profile" },
      { label: "Mounting Points", value: "CNC Machined 6061 Aluminum" },
    ],
  },
  {
    id: "assembly",
    code: "04",
    tabLabel: "Rear & TIG",
    title: "Exploded Rear Axle & TIG Nodes",
    deptHref: "/departments?dept=cad-cae",
    deptLabel: "CAD & CAE Division",
    image: "/departments/components/cad_axial_explode.png",
    imageAlt: "Exploded rear live axle, bearing carriers, hub flange, rotor, and caliper assembly",
    calloutValue: "0.05 MM",
    calloutLabel: "SolidWorks Billet & Fixture Tolerance",
    summary:
      "Every rear axle carrier, hub flange, and TIG-gusseted steering node is validated in SolidWorks FEA before laser-cutting and CNC billet machining on campus.",
    rows: [
      { label: "CAD Suite", value: "SolidWorks Full-Kart Assembly" },
      { label: "Rear Live Axle", value: "Hollow Chromoly Shaft + Billet Hubs" },
      { label: "Frame Joining", value: "Precision Purged TIG Welds" },
      { label: "Bearing Housings", value: "Dual-Row Self-Aligning Flange" },
      { label: "2027 Evolution", value: "Dual CV Refinement + EV Packaging" },
    ],
  },
];

const SUBSYSTEM_ICONS = {
  powertrain: Cog,
  braking: Disc,
  chassis: Wrench,
  assembly: Layers,
} as const;

export default function SpecsShowcaseClient() {
  const [activeId, setActiveId] = useState<string>(SUBSYSTEMS[0].id);
  const current = SUBSYSTEMS.find((s) => s.id === activeId) ?? SUBSYSTEMS[0];
  const Icon = SUBSYSTEM_ICONS[current.id as keyof typeof SUBSYSTEM_ICONS] ?? Cog;

  return (
    <div className="vd-container">
      {/* Header row + frosted selector pills */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <div className="vd-eyebrow mb-3">02 — Subsystem Deep Dive</div>
          <h2 className="vd-heading text-[clamp(1.9rem,3.4vw,2.9rem)]">
            Hardware{" "}
            <span style={{ color: "var(--orange)" }}>Breakdown</span>
          </h2>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full self-start lg:self-auto"
          style={{
            background: "rgba(255,255,255,0.88)",
            backdropFilter: "blur(12px)",
            border: "1px solid var(--line)",
            boxShadow: "var(--shadow-sm)",
          }}
          role="tablist"
          aria-label="Kart subsystems"
        >
          {SUBSYSTEMS.map((item) => {
            const isAct = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isAct}
                onClick={() => setActiveId(item.id)}
                className="px-3.5 py-2 rounded-full text-[11.5px] font-semibold tracking-tight transition-all cursor-pointer flex items-center gap-1.5"
                style={{
                  background: isAct ? "#FF4F00" : "transparent",
                  color: isAct ? "#ffffff" : "var(--ink-muted)",
                  boxShadow: isAct ? "0 2px 10px rgba(255,79,0,0.28)" : "none",
                }}
              >
                <span
                  className="font-mono-tech text-[9.5px] opacity-80"
                  style={{ color: isAct ? "#ffffff" : "var(--orange)" }}
                >
                  {item.code}
                </span>
                {item.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main studio card */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--line)",
          borderRadius: "var(--r-lg)",
          boxShadow: "var(--shadow-md)",
        }}
      >
        {/* Left studio component pedestal */}
        <div
          className="lg:col-span-6 relative p-6 sm:p-8 flex flex-col justify-between min-h-[340px] sm:min-h-[400px]"
          style={{
            background:
              "radial-gradient(ellipse 80% 75% at 50% 48%, #ffffff 0%, #faf9f5 68%, #f1eee5 100%)",
            borderBottom: "1px solid var(--line-soft)",
          }}
        >
          <div className="flex items-center justify-between gap-3 relative z-10">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{
                background: "rgba(255,255,255,0.92)",
                border: "1px solid var(--line)",
                color: "var(--ink)",
              }}
            >
              <Icon className="w-3 h-3" style={{ color: "var(--orange)" }} />
              {current.code} · {current.tabLabel}
            </span>

            <Link
              href={current.deptHref}
              className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-[0.14em] transition-colors hover:underline"
              style={{ color: "var(--orange)" }}
            >
              {current.deptLabel}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={current.image}
              src={current.image}
              alt={current.imageAlt}
              className="w-full max-h-[290px] object-contain select-none transition-all duration-300"
              style={{ filter: "drop-shadow(0 18px 24px rgba(10,10,10,0.1))" }}
            />
          </div>

          {/* Floating telemetry metric callout */}
          <div
            className="relative z-10 flex items-baseline justify-between gap-4 px-4 py-3 rounded-xl"
            style={{
              background: "rgba(255,255,255,0.9)",
              backdropFilter: "blur(10px)",
              border: "1px solid var(--line)",
            }}
          >
            <div className="vd-stat-num text-2xl sm:text-3xl" style={{ color: "var(--orange)" }}>
              {current.calloutValue}
            </div>
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-right" style={{ color: "var(--ink-muted)" }}>
              {current.calloutLabel}
            </div>
          </div>
        </div>

        {/* Right specification ledger */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-black text-2xl sm:text-[1.7rem] uppercase leading-tight tracking-tight mb-2.5">
              {current.title}
            </h3>
            <p className="text-sm leading-relaxed mb-7" style={{ color: "var(--ink-muted)" }}>
              {current.summary}
            </p>

            <div className="divide-y" style={{ borderColor: "var(--line)" }}>
              {current.rows.map((r) => (
                <div
                  key={r.label}
                  className="py-3 flex items-baseline justify-between gap-4"
                  style={{ borderBottom: "1px solid var(--line-soft)" }}
                >
                  <span
                    className="font-mono-tech text-[11px] uppercase tracking-[0.12em] shrink-0"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {r.label}
                  </span>
                  <span className="font-semibold text-[13.5px] text-right" style={{ color: "var(--ink)" }}>
                    {r.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 mt-6 flex flex-wrap items-center justify-between gap-3" style={{ borderTop: "1px solid var(--line)" }}>
            <a
              href="#cad-bay"
              className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 transition-colors hover:opacity-80"
              style={{ color: "var(--orange)" }}
            >
              Inspect 3D CAD Meshes Below
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <Link href={current.deptHref} className="vd-btn vd-btn-ghost vd-btn-sm">
              View Team Lead
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
