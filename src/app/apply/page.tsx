"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PublicNavbar from "@/components/PublicNavbar";
import PublicFooter from "@/components/PublicFooter";
import brochure from "@/data/brochure_data.json";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";

const DIVISIONS = [
  { id: "CV",        label: "Combustion Vehicle (CV)" },
  { id: "EV",        label: "Electric Vehicle (EV)"   },
  { id: "Corporate", label: "Corporate & Management"   },
];

export default function ApplyPage() {
  const [fullName,    setFullName]    = useState("");
  const [regNumber,   setRegNumber]   = useState("");
  const [email,       setEmail]       = useState("");
  const [phone,       setPhone]       = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("2nd Year");
  const [division,    setDivision]    = useState("CV");
  const [subTeam,     setSubTeam]     = useState(brochure.departmentsPage[0]?.name || "Mechanical Engineering");
  const [motivation,  setMotivation]  = useState("");
  const [submitting,  setSubmitting]  = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error,       setError]       = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preSub = params.get("subTeam");
    if (preSub) setSubTeam(preSub);
  }, []);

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
    <div className="min-h-screen flex flex-col bg-black text-white">
      <PublicNavbar />

      <main className="flex-1">
        {/* Page hero */}
        <div className="relative overflow-hidden vd-grid-bg" style={{ borderBottom: "1px solid rgba(255,79,0,0.15)" }}>
          <div className="vd-speed-lines absolute inset-0 opacity-40 pointer-events-none" />
          <div className="vd-container py-14">
            <div className="vd-eyebrow mb-3">On-Site Recruitment Portal</div>
            <h1 className="vd-heading text-5xl sm:text-6xl">
              Join<br /><span style={{ color: "#FF4F00" }}>Vayu Drifters</span>
            </h1>
            <p className="text-sm max-w-xl mt-4 leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              Apply directly for the {brochure.brand.institution} collegiate racing crew. Team leadership reviews every application directly on the Admin dashboard.
            </p>
          </div>
        </div>

        <div className="vd-container py-14">
          <div className="max-w-2xl mx-auto">

            {submittedId ? (
              <div className="vd-card p-10 text-center space-y-5">
                <CheckCircle2 className="w-12 h-12 mx-auto" style={{ color: "#34d399" }} />
                <div>
                  <div className="vd-eyebrow mb-2">Status: Received</div>
                  <h2 className="vd-heading text-2xl mb-3">Application Logged</h2>
                  <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
                    Thank you, <span className="text-white font-semibold">{fullName}</span> ({regNumber}). Your application for{" "}
                    <span className="font-mono-tech" style={{ color: "#FF4F00" }}>{division} / {subTeam}</span> has been submitted for review.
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
              <form onSubmit={handleSubmit} className="vd-card p-8 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="vd-label">Full Name</label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="vd-input"
                    />
                  </div>
                  <div>
                    <label className="vd-label">Registration Number</label>
                    <input
                      required
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. 24BME10214"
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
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
      </main>

      <PublicFooter />
    </div>
  );
}
