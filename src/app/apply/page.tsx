"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import FloatingSideMenu from "@/components/FloatingSideMenu";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, CheckCircle2, Lock, Send } from "lucide-react";

const DIVISIONS = [
  { id: "CV",        label: "Combustion Vehicle (CV)" },
  { id: "EV",        label: "Electric Vehicle (EV)"   },
  { id: "Corporate", label: "Corporate & Management"   },
];

function ApplyPageContent() {
  const searchParams = useSearchParams();
  const initialSubTeam = searchParams.get("subTeam") || brochure.departmentsPage[0]?.name || "Corporate";
  const [fullName,    setFullName]    = useState("");
  const [regNumber,   setRegNumber]   = useState("");
  const [email,       setEmail]       = useState("");
  const [phone,       setPhone]       = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("2nd Year");
  const [division,    setDivision]    = useState("CV");
  const [subTeam,     setSubTeam]     = useState(initialSubTeam);
  const [motivation,  setMotivation]  = useState("");
  const [submitting,  setSubmitting]  = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error,       setError]       = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, regNumber, email, phone, yearOfStudy, division, subTeam, motivation }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit application right now.");
      } else {
        setSubmittedId(data.application?.id || "submitted");
      }
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <PublicNavbar />
      <FloatingSideMenu />

      <main className="flex-1">
        {/* Light cyclorama hero */}
        <section
          className="relative overflow-hidden py-14 md:py-16 px-4 md:pl-22 md:pr-10"
          style={{
            background:
              "radial-gradient(ellipse 78% 72% at 60% 42%, #ffffff 0%, #f5f3ed 58%, #eae7de 100%)",
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div className="vd-container flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="vd-wordmark-thin text-[0.7rem] tracking-[0.2em]">VAYU —</span>
                <span className="vd-eyebrow">On-Site Recruitment Portal</span>
              </div>
              <h1
                className="vd-heading"
                style={{ fontSize: "clamp(2.4rem, 4.6vw, 3.8rem)" }}
              >
                Join <span style={{ color: "var(--orange)" }}>Vayu Drifters</span>
              </h1>
            </div>
            <p className="text-sm max-w-md leading-relaxed" style={{ color: "var(--ink-muted)" }}>
              Apply directly for the {brochure.brand.institution} collegiate racing crew. Team leadership reviews every application on the Admin dashboard.
            </p>
          </div>
        </section>

        {/* Application layout */}
        <section className="py-12 md:py-16 px-4 md:pl-22 md:pr-10">
          <div className="vd-container grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-8 items-start">
            {/* Left overview sidebar */}
            <aside className="space-y-5">
              <div className="vd-card p-6 space-y-4">
                <div className="vd-eyebrow text-[0.58rem]">06 Core Divisions</div>
                <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  Select the technical or corporate division where you want to build for the 2027 EV &amp; refined CV competition karts.
                </p>
                <div className="space-y-2.5 pt-1">
                  {brochure.departmentsPage.map((dept) => {
                    const isPicked = subTeam === dept.name;
                    return (
                      <button
                        key={dept.name}
                        type="button"
                        onClick={() => setSubTeam(dept.name)}
                        className="w-full text-left p-3 rounded-xl transition-all cursor-pointer"
                        style={{
                          background: isPicked ? "var(--orange-soft)" : "var(--bg-tint)",
                          border: `1px solid ${isPicked ? "var(--orange-mid)" : "var(--line)"}`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm uppercase" style={{ color: "var(--ink)" }}>
                            {dept.name}
                          </span>
                          {isPicked && (
                            <span className="font-mono-tech text-[0.56rem] font-bold uppercase tracking-wider" style={{ color: "var(--orange)" }}>
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                          {dept.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="vd-card p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="vd-eyebrow text-[0.55rem]">Existing Member?</div>
                  <div className="text-xs mt-1" style={{ color: "var(--ink-muted)" }}>
                    Access attendance, fees &amp; tasks.
                  </div>
                </div>
                <Link href="/login" className="vd-btn vd-btn-ghost vd-btn-xs inline-flex items-center gap-1.5 shrink-0">
                  <Lock className="w-3 h-3" style={{ color: "var(--orange)" }} />
                  Team Portal
                </Link>
              </div>
            </aside>

            {/* Right form panel */}
            <div>
              {submittedId ? (
                <div className="vd-card p-10 text-center space-y-5">
                  <CheckCircle2 className="w-12 h-12 mx-auto" style={{ color: "#059669" }} />
                  <div>
                    <div className="vd-eyebrow mb-2">Status: Received</div>
                    <h2 className="vd-heading text-2xl mb-3">Application Logged</h2>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                      Thank you, <span className="font-semibold" style={{ color: "var(--ink)" }}>{fullName}</span> ({regNumber}). Your application for{" "}
                      <span className="font-mono-tech font-bold" style={{ color: "var(--orange)" }}>{division} / {subTeam}</span> has been submitted for review.
                    </p>
                  </div>
                  <div className="pt-2 flex justify-center gap-3 flex-wrap">
                    <Link href="/" className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                      Back to Home <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedId(null);
                        setFullName(""); setRegNumber(""); setEmail(""); setPhone(""); setMotivation("");
                      }}
                      className="vd-btn vd-btn-ghost vd-btn-sm"
                    >
                      Submit Another
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="vd-card p-6 sm:p-8 space-y-5">
                  <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--line)" }}>
                    <div>
                      <div className="vd-eyebrow text-[0.55rem]">Candidate Form</div>
                      <h2 className="vd-heading text-xl mt-1">Recruitment Application</h2>
                    </div>
                    <span className="vd-badge vd-badge-orange">Season 2027</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="vd-label">Full Name</label>
                      <input
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full Student Name"
                        className="vd-input"
                      />
                    </div>
                    <div>
                      <label className="vd-label">Registration Number</label>
                      <input
                        required
                        value={regNumber}
                        onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. 25BAS10100"
                        className="vd-input font-mono-tech"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="vd-label">VIT Bhopal Email</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@vitbhopal.ac.in"
                        className="vd-input"
                      />
                    </div>
                    <div>
                      <label className="vd-label">WhatsApp / Phone</label>
                      <input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="vd-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="sm:col-span-2">
                      <label className="vd-label">Division</label>
                      <select
                        value={division}
                        onChange={(e) => setDivision(e.target.value)}
                        className="vd-select"
                      >
                        {DIVISIONS.map((d) => (
                          <option key={d.id} value={d.id}>{d.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="vd-label">Sub-Team</label>
                      <select
                        value={subTeam}
                        onChange={(e) => setSubTeam(e.target.value)}
                        className="vd-select"
                      >
                        {brochure.departmentsPage.map((d) => (
                          <option key={d.name} value={d.name}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="vd-label">Year of Study</label>
                      <select
                        value={yearOfStudy}
                        onChange={(e) => setYearOfStudy(e.target.value)}
                        className="vd-select"
                      >
                        {["1st Year", "2nd Year", "3rd Year", "4th Year"].map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="vd-label">Skills &amp; Why Vayu Drifters?</label>
                    <textarea
                      required
                      rows={4}
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value)}
                      placeholder="Share relevant experience in SolidWorks, ANSYS, welding, wiring, electronics, sponsorship outreach, or media..."
                      className="vd-textarea"
                    />
                  </div>

                  {error && <div className="vd-notice-red">{error}</div>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="vd-btn vd-btn-primary w-full justify-center gap-2 py-3.5 disabled:opacity-60"
                  >
                    {submitting ? (
                      <><div className="vd-spinner vd-spinner-sm" /> Submitting…</>
                    ) : (
                      <><Send className="w-4 h-4" /> Submit Application</>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

export default function ApplyPage() {
  return (
    <Suspense fallback={null}>
      <ApplyPageContent />
    </Suspense>
  );
}
