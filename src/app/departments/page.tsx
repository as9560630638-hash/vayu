import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export default function DepartmentsPage() {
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
                <div className="vd-eyebrow mb-3">Engineering &amp; Operations</div>
                <h1 className="vd-heading text-5xl sm:text-6xl">
                  Our<br /><span style={{ color: "#FF4F00" }}>Departments</span>
                </h1>
                <p className="text-sm max-w-2xl mt-4 leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                  Organized under three core divisions —{" "}
                  <span className="text-white font-semibold">Corporate</span>,{" "}
                  <span className="text-white font-semibold">Combustion Vehicle (CV)</span>, and{" "}
                  <span className="text-white font-semibold">Electric Vehicle (EV)</span> — across six specialized sub-teams.
                </p>
              </div>
              <Link href="/apply" className="vd-btn vd-btn-primary vd-btn-sm shrink-0 flex items-center gap-2">
                Join a Department <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="vd-container py-14 space-y-12">

          {/* Division pills */}
          <div className="flex flex-wrap gap-3">
            {brochure.teamPortalDepartments.map((div) => (
              <span key={div} className="vd-badge vd-badge-orange px-3 py-1.5 text-sm">
                {div}
              </span>
            ))}
          </div>

          {/* Department cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {brochure.departmentsPage.map((dept) => (
              <div key={dept.name} className="vd-card p-7 flex flex-col justify-between gap-6">
                <div>
                  <h2 className="vd-heading text-xl mb-1" style={{ color: "#FF4F00" }}>{dept.name}</h2>
                  <p className="text-sm leading-relaxed mb-5" style={{ color: "rgba(255,255,255,0.65)" }}>{dept.description}</p>
                  <div className="vd-eyebrow text-[0.55rem] mb-3">Key Roles</div>
                  <ul className="space-y-2">
                    {dept.roles.map((role) => (
                      <li key={role} className="flex items-center gap-2 text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "#FF4F00" }} />
                        <span>{role}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={`/apply?subTeam=${encodeURIComponent(dept.name)}`}
                  className="vd-btn vd-btn-ghost vd-btn-sm flex items-center justify-center gap-2"
                >
                  Apply to {dept.name} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
