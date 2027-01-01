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
    title: "Hero Xtreme 160 cc Drivetrain",
    deptHref: "/departments?dept=powertrain",
    deptLabel: "Powertrain Division",
    image: "/departments/components/powertrain_engine.png",
    imageAlt: "Hero Xtreme 160 cc air-cooled powertrain assembly",
    calloutValue: "163.2 CC",
    calloutLabel: "Air-Cooled Single-Cylinder · ~15 PS",
    summary:
      "Built around the Hero Xtreme 160 cc (163.2 cc) air-cooled engine (~15 PS) driving a 420/H-type roller chain & sprocket over an in-house lathe-turned 25 mm / 1.2 m solid mild-steel rear axle.",
    rows: [
      { label: "Engine Platform", value: "Hero Xtreme 160 cc (163.2 cc)" },
      { label: "Configuration", value: "Single-Cylinder Air-Cooled" },
      { label: "Rated Power Output", value: "~15 PS" },
      { label: "Final Drive", value: "420 / H-Type Roller Chain & Sprocket" },
      { label: "Rear Live Axle", value: "25 mm / 1.2 m Solid Mild Steel" },
      { label: "Electrical System", value: "12V (7–12 Ah) CDI · Kill Switch" },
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
    imageAlt: "Single rear 180 mm hydraulic brake disc rotor with 2-piston caliper",
    calloutValue: "180 MM",
    calloutLabel: "Single Rear Hydraulic Disc · 2-Piston Caliper",
    summary:
      "Single rear 180 mm hydraulic disc brake paired with a 2-piston caliper, 12–15 mm bore master cylinder, braided hydraulic line, and an in-house fabricated 5 mm steel pedal.",
    rows: [
      { label: "Rear Rotor", value: "Single Rear 180 mm Hydraulic Disc" },
      { label: "Brake Caliper", value: "2-Piston Hydraulic Caliper" },
      { label: "Master Cylinder", value: "12–15 mm Bore Cylinder" },
      { label: "Hydraulic Line", value: "Braided Hydraulic Line" },
      { label: "Pedal Assembly", value: "In-House 5 mm Steel Brake Pedal" },
    ],
  },
  {
    id: "chassis",
    code: "03",
    tabLabel: "Chassis",
    title: "Mild Steel Tubular Spaceframe",
    deptHref: "/departments?dept=manufacturing",
    deptLabel: "Manufacturing Division",
    image: "/departments/components/chassis_rollcage.png",
    imageAlt: "MIG-welded 20x40x1.5 mm mild steel tubular kart chassis",
    calloutValue: "AIR 2",
    calloutLabel: "Cost & Manufacturing · ₹80K–90K Target Build",
    summary:
      "Welded tubular spaceframe evaluated against AISI 4130 (~3× cost) and fabricated in-house using 20×40×1.5 mm mild steel rectangular tubing, 5–6 hrs MIG welding, and 3D-printed jigs.",
    rows: [
      { label: "Frame Material", value: "20×40×1.5 mm Mild Steel Tube" },
      { label: "Welding Process", value: "In-House MIG (5–6 hrs) + Jigs" },
      { label: "Wheels & Tires", value: "4× 5\" Aluminum Rims · Dry Slicks" },
      { label: "Bodywork Panels", value: "2 mm Aluminum Floor & Side Panels" },
      { label: "Driver Restraint", value: "Steel Seat Pan · 5-Point Harness" },
    ],
  },
  {
    id: "assembly",
    code: "04",
    tabLabel: "CAD & CAE",
    title: "SolidWorks CAD & ANSYS FEA",
    deptHref: "/departments?dept=cad-cae",
    deptLabel: "CAD & CAE Division",
    image: "/departments/components/cad_axial_explode.png",
    imageAlt: "Exploded rear axle, steering linkage, spindle, and hub assembly",
    calloutValue: "AIR 4",
    calloutLabel: "88/100 pts Engineering Design · IKR 2026",
    summary:
      "Full-kart CAD modeling in SolidWorks & Dassault 3DEXPERIENCE paired with ANSYS Workbench (24R2) static/impact/thermal validation and VI-grade dynamics simulation.",
    rows: [
      { label: "CAD & Collaboration", value: "SolidWorks (2025/2027) · 3DEXPERIENCE" },
      { label: "CAE / FEA Stack", value: "ANSYS Workbench 24R2 Student" },
      { label: "Dynamics Simulation", value: "VI-grade · Ackermann Steering" },
      { label: "Steering & Links", value: "300–350 mm Wheel · 5/8\" Tie-Rods · 4× Heim" },
      { label: "2027 EV Roadmap", value: "Distinct EV CAD · Altium PCB Stack" },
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
