"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Shield, UserCheck } from "lucide-react";

const QUICK_ROLES = [
  { label: "Captain (Admin)",             email: "captain@vayudrifters.in",   pass: "Admin@123",  tier: "ADMIN"  },
  { label: "Team Manager (Admin)",        email: "manager@vayudrifters.in",   pass: "Admin@123",  tier: "ADMIN"  },
  { label: "Faculty Coordinator (Admin)", email: "faculty@vayudrifters.in",   pass: "Admin@123",  tier: "ADMIN"  },
  { label: "Member (Self-Only View)",     email: "aarav@vayudrifters.in",     pass: "Member@123", tier: "MEMBER" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.authenticated && d.redirectTo) window.location.replace(d.redirectTo); })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Sign in failed"); setLoading(false); return; }
      window.location.assign(data.redirectTo || "/portal");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* ── Left visual panel ──────────────────────────────────────────── */}
      <div
        className="hidden lg:flex flex-col justify-end relative overflow-hidden"
        style={{ width: "52%", background: "#000" }}
      >
        <img
          src="/hero-gokart.jpg"
          alt="Vayu Drifters Kart"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: 0.45, filter: "grayscale(30%)" }}
        />
        <div className="absolute inset-0" style={{
          background: "linear-gradient(to right, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.85) 100%)"
        }} />
        <div className="absolute inset-0 vd-speed-lines opacity-50" />
        <div className="absolute inset-0 vd-grid-bg opacity-40" />

        {/* Race number accent */}
        <div
          className="absolute right-[-1rem] top-10 font-mono-tech font-black select-none pointer-events-none"
          style={{ fontSize: "22rem", lineHeight: 1, color: "rgba(255,79,0,0.04)" }}
          aria-hidden
        >
          26
        </div>

        {/* Left orange stripe */}
        <div className="absolute left-0 top-0 bottom-0 w-[2px]"
          style={{ background: "linear-gradient(to bottom, transparent, #FF4F00 20%, #FF4F00 80%, transparent)" }} />

        {/* Content */}
        <div className="relative z-10 p-14 pb-16">
          <div className="flex items-center gap-3 mb-6">
            <img src="/newlogo.png" alt="VD" className="h-10 w-10 object-contain" />
            <div>
              <div className="vd-skew-title text-xl">VAYU <span style={{ color: "#FF4F00" }}>DRIFTERS</span></div>
              <div className="font-mono-tech text-[0.55rem] tracking-[0.3em] uppercase" style={{ color: "rgba(255,255,255,0.35)" }}>
                VIT Bhopal Motorsport
              </div>
            </div>
          </div>
          <h2 className="vd-heading text-5xl mb-4">TEAM<br /><span style={{ color: "#FF4F00" }}>PORTAL</span></h2>
          <p className="text-sm max-w-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
            Secure access for whitelisted team members. 2-tier RBAC with Admin full-access and Member self-only isolation.
          </p>
        </div>
      </div>

      {/* ── Right form panel ───────────────────────────────────────────── */}
      <div
        className="flex-1 flex flex-col items-center justify-center px-6 py-14 relative"
        style={{ background: "#080808", borderLeft: "1px solid rgba(255,255,255,0.07)" }}
      >
        {/* Mobile logo */}
        <div className="lg:hidden mb-10 flex items-center gap-3">
          <img src="/newlogo.png" alt="VD" className="h-9 w-9 object-contain" />
          <div className="vd-skew-title text-xl">VAYU <span style={{ color: "#FF4F00" }}>DRIFTERS</span></div>
        </div>

        <div className="w-full max-w-sm">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 flex items-center justify-center shrink-0"
                style={{ background: "rgba(255,79,0,0.1)", border: "1px solid rgba(255,79,0,0.3)" }}>
                <Lock className="w-4 h-4" style={{ color: "#FF4F00" }} />
              </div>
              <div>
                <div className="vd-eyebrow text-[0.55rem]">Restricted Access</div>
                <div className="font-display font-black text-lg uppercase">Sign In</div>
              </div>
            </div>
            <div className="h-px w-full" style={{ background: "rgba(255,79,0,0.2)" }} />
          </div>

          {/* Quick credentials */}
          <div className="mb-6">
            <div className="vd-eyebrow text-[0.55rem] mb-3">Demo Credentials</div>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_ROLES.map((item) => (
                <button
                  key={item.email}
                  type="button"
                  onClick={() => { setEmail(item.email); setPassword(item.pass); setError(""); }}
                  className="text-left p-2.5 transition-colors vd-lift"
                  style={{
                    background: "rgba(0,0,0,0.5)",
                    border: "1px solid rgba(255,255,255,0.1)",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255,79,0,0.4)")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
                >
                  <div className="flex items-center gap-1 mb-1">
                    {item.tier === "ADMIN"
                      ? <Shield className="w-2.5 h-2.5" style={{ color: "#FF4F00" }} />
                      : <UserCheck className="w-2.5 h-2.5" style={{ color: "#FF4F00" }} />}
                    <span className="font-mono-tech text-[0.55rem] uppercase tracking-wider" style={{ color: "#FF4F00" }}>
                      {item.tier}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-white leading-tight">{item.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="vd-label">Team Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@vayudrifters.in"
                className="vd-input"
              />
            </div>
            <div>
              <label className="vd-label">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="vd-input"
              />
            </div>

            {error && (
              <div className="vd-notice-red text-xs">{error}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="vd-btn vd-btn-primary w-full justify-center gap-2 py-3.5 disabled:opacity-60"
            >
              {loading ? (
                <><div className="vd-spinner vd-spinner-sm" /> Signing In…</>
              ) : (
                <>Enter Portal <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          <p className="mt-6 text-center font-mono-tech text-[0.65rem] text-white/35">
            Not a member?{" "}
            <Link href="/apply" className="transition-colors hover:text-white" style={{ color: "#FF4F00" }}>
              Apply to join →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
