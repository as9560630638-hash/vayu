import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FbxViewer from "@/components/FbxViewer";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, Box, Cpu, Disc, Flame, Wrench } from "lucide-react";

const CAD_ASSETS = [
  { name: "Full Kart Assembly",           file: brochure.home.kart3d.fbxModel,       size: "56.6 MB" },
  { name: "IKR 2025 Tubular Chassis",     file: brochure.specsPage.chassisFbx,       size: "1.6 MB"  },
  { name: "Hero Xtreme 160R Powertrain",  file: brochure.specsPage.engineFbx,        size: "3.7 MB"  },
  { name: "SS304 Custom Rotor Plate",     file: brochure.specsPage.rotorFbx,         size: "264 KB"  },
];

export default function SpecsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* Page hero */}
        <div className="relative overflow-hidden vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,79,0,0.15)" }}>
          <div className="vd-speed-lines absolute inset-0 opacity-40 pointer-events-none" />
          <div className="vd-container py-14">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="vd-eyebrow mb-3">Technical Specifications</div>
                <h1 className="vd-heading text-5xl sm:text-6xl">
                  Precision<br /><span style={{ color: "#FF4F00" }}>Engineering</span>
                </h1>
              </div>
              <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm shrink-0 flex items-center gap-2">
                Build With Us <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="vd-container py-14 space-y-14">

          {/* Interactive 3D Subsystems */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <FbxViewer
              modelUrl={brochure.specsPage.rotorFbx}
              label="SS304 Custom Rotor Plate"
              heightClass="h-[280px]"
              initialRotation={[-0.25, 0, 0]}
            />
            <FbxViewer
              modelUrl={brochure.specsPage.chassisFbx}
              label="IKR 2025 Spec Chassis"
              heightClass="h-[280px]"
              initialRotation={[Math.PI / 2, 0, 0]}
            />
            <FbxViewer
              modelUrl={brochure.specsPage.engineFbx}
              label="Hero Xtreme 160R 4V Engine"
              heightClass="h-[280px]"
              initialRotation={[-Math.PI / 2, 0, 0]}
            />
          </div>

          {/* Spec cards grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              { icon: Disc,   title: "Braking System",    specs: brochure.specsPage.braking },
              { icon: Wrench, title: "Rigid Chassis Core", specs: brochure.specsPage.chassis },
              { icon: Flame,  title: "Raw Powertrain",    specs: brochure.specsPage.engine  },
            ].map(({ icon: Icon, title, specs }) => (
              <div key={title} className="vd-card p-7 space-y-5">
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" style={{ color: "#FF4F00" }} />
                  <h2 className="vd-heading text-xl">{title}</h2>
                </div>
                <div className="space-y-0">
                  {specs.map((s, i) => (
                    <div key={s.label} className="vd-inset px-4 py-2.5 flex justify-between items-center gap-4"
                      style={{ marginTop: i === 0 ? 0 : 2 }}>
                      <span className="font-mono-tech text-[0.65rem] flex items-center gap-1.5 min-w-0"
                        style={{ color: "rgba(255,255,255,0.82)" }}>
                        <span style={{ color: "rgba(255,79,0,0.75)", fontSize: "0.6rem" }}>›</span>
                        {s.label}
                      </span>
                      <span className="font-display text-xs font-bold text-white text-right shrink-0">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* CAD downloads */}
          <section className="vd-card overflow-hidden">
            <div className="p-6 flex items-center gap-3" style={{ borderBottom: "1px solid var(--border-dim)" }}>
              <Box className="w-5 h-5" style={{ color: "#FF4F00" }} />
              <div>
                <h2 className="vd-heading text-xl">CAD &amp; 3D FBX Assembly Models</h2>
                <p className="font-mono-tech text-[0.6rem] mt-0.5 uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.65)" }}>
                  Official Autodesk FBX assemblies from the Vayu Drifters engineering repository
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {CAD_ASSETS.map((asset, i) => (
                <a
                  key={asset.name}
                  href={asset.file}
                  download
                  className="vd-glow-card p-5 block"
                  style={i > 0 ? { borderLeft: "1px solid rgba(255,79,0,0.12)" } : {}}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Cpu className="w-4 h-4" style={{ color: "#FF4F00" }} />
                    <span className="font-mono-tech text-[0.55rem] uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{ color: "rgba(255,79,0,0.9)", background: "rgba(255,79,0,0.1)", border: "1px solid rgba(255,79,0,0.2)" }}>
                      {asset.size}
                    </span>
                  </div>
                  <div className="font-display text-sm font-bold text-white leading-snug mb-1.5">{asset.name}</div>
                  <div className="font-mono-tech text-[0.52rem] truncate" style={{ color: "rgba(255,79,0,0.55)" }}>{asset.file}</div>
                </a>
              ))}
            </div>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
