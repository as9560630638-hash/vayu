"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock, Shield, UserCheck } from "lucide-react";

const QUICK_ROLES = [
  { label: "Captain CV (Admin)",          email: "akshaj.25bas10100@vitbhopal.ac.in",    pass: "Admin@123",  tier: "ADMIN"  },
  { label: "Captain EV · SPOC (Admin)",   email: "manas.25bas10041@vitbhopal.ac.in",     pass: "Admin@123",  tier: "ADMIN"  },
  { label: "Faculty Advisor (Admin)",     email: "pushpdant.jain@vitbhopal.ac.in",       pass: "Admin@123",  tier: "ADMIN"  },
  { label: "Corporate Member View",       email: "ankit.25bai11523@vitbhopal.ac.in",     pass: "Member@123", tier: "MEMBER" },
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
    <div
      className="min-h-screen flex"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      {/* ── Left visual paddock panel ──────────────────────────────────── */}
      <div
        className="hidden lg:flex flex-col justify-between relative overflow-hidden p-12 xl:p-14"
        style={{ width: "48%", background: "#0e0e11", color: "#ffffff" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-gokart.jpg"
          alt="Vayu Drifters Kart"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: 0.42, filter: "grayscale(25%)" }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(155deg, rgba(14,14,17,0.72) 0%, rgba(14,14,17,0.88) 100%)",
          }}
        />
        <div
          className="absolute left-0 top-0 bottom-0 w-[3px]"
          style={{
            background:
              "linear-gradient(to bottom, transparent, #FF4F00 20%, #FF4F00 80%, transparent)",
          }}
        />

        {/* Race number ambient watermark */}
        <div
          className="absolute right-[-1.5rem] top-8 font-mono-tech font-black select-none pointer-events-none"
          style={{ fontSize: "20rem", lineHeight: 1, color: "rgba(255,79,0,0.08)" }}
          aria-hidden
        >
          02
        </div>

        {/* Top back link */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono-tech text-[0.62rem] uppercase tracking-[0.14em] transition-colors"
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              color: "#ffffff",
            }}
          >
            <ArrowLeft className="w-3 h-3" style={{ color: "#FF4F00" }} />
            Back to Site
          </Link>
        </div>

        {/* Bottom identity copy */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/newlogo.png" alt="VD" className="h-10 w-10 object-contain" />
            <div>
              <div className="font-display font-black italic text-xl uppercase text-white">
                VAYU <span style={{ color: "#FF4F00" }}>DRIFTERS</span>
              </div>
              <div
                className="font-mono-tech text-[0.58rem] tracking-[0.26em] uppercase"
                style={{ color: "rgba(255,255,255,0.58)" }}
              >
                VIT Bhopal Motorsport
              </div>
            </div>
          </div>

          <h2
            className="font-display font-black uppercase tracking-tight mb-4"
            style={{
              fontSize: "clamp(2.8rem, 4.4vw, 3.8rem)",
              lineHeight: 0.94,
              color: "#ffffff",
            }}
          >
            TEAM
            <br />
            <span style={{ color: "#FF4F00" }}>PORTAL</span>
          </h2>
          <p
            className="text-sm max-w-xs leading-relaxed"
            style={{ color: "rgba(255,255,255,0.68)" }}
          >
            Secure workspace for whitelisted team members — fees, attendance rosters, tasks, funding tickets, and recruitment reviews.
          </p>
        </div>
      </div>

      {/* ── Right light studio login panel ─────────────────────────────── */}
      <div
        className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 42%, #ffffff 0%, #f5f3ed 60%, #efede6 100%)",
        }}
      >
        {/* Mobile top header */}
        <div className="lg:hidden mb-8 flex items-center justify-between w-full max-w-sm">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/newlogo.png" alt="VD" className="h-8 w-8 object-contain" />
            <span className="font-display font-black text-base uppercase" style={{ color: "var(--ink)" }}>
              VAYU <span style={{ color: "var(--orange)" }}>DRIFTERS</span>
            </span>
          </Link>
          <Link href="/" className="vd-btn vd-btn-ghost vd-btn-xs">Back</Link>
        </div>

        <div className="vd-card w-full max-w-md p-7 sm:p-8">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: "var(--orange-soft)",
                  border: "1px solid var(--orange-mid)",
                }}
              >
                <Lock className="w-4 h-4" style={{ color: "var(--orange)" }} />
              </div>
              <div>
                <div className="vd-eyebrow text-[0.55rem]">Restricted Access</div>
                <h1 className="font-display font-black text-xl uppercase" style={{ color: "var(--ink)" }}>
                  Sign In
                </h1>
              </div>
            </div>
            <div className="h-px w-full" style={{ background: "var(--line)" }} />
          </div>

          {/* Quick credentials */}
          <div className="mb-6">
            <div className="vd-eyebrow text-[0.55rem] mb-2.5">Quick Role Fill</div>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_ROLES.map((item) => {
                const isSelected = email === item.email;
                return (
                  <button
                    key={item.email}
                    type="button"
                    onClick={() => { setEmail(item.email); setPassword(item.pass); setError(""); }}
                    className="text-left p-2.5 rounded-xl transition-all cursor-pointer"
                    style={{
                      background: isSelected ? "var(--orange-soft)" : "var(--bg-tint)",
                      border: `1px solid ${isSelected ? "var(--orange-mid)" : "var(--line)"}`,
                    }}
                  >
                    <div className="flex items-center gap-1 mb-0.5">
                      {item.tier === "ADMIN" ? (
                        <Shield className="w-2.5 h-2.5" style={{ color: "var(--orange)" }} />
                      ) : (
                        <UserCheck className="w-2.5 h-2.5" style={{ color: "var(--orange)" }} />
                      )}
                      <span
                        className="font-mono-tech text-[0.54rem] font-bold uppercase tracking-wider"
                        style={{ color: "var(--orange)" }}
                      >
                        {item.tier}
                      </span>
                    </div>
                    <div
                      className="text-xs font-semibold leading-tight"
                      style={{ color: "var(--ink)" }}
                    >
                      {item.label}
                    </div>
                  </button>
                );
              })}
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
                placeholder="name@vitbhopal.ac.in"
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

            {error && <div className="vd-notice-red text-xs">{error}</div>}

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

          <p
            className="mt-6 text-center font-mono-tech text-[0.64rem]"
            style={{ color: "var(--ink-muted)" }}
          >
            Not a member?{" "}
            <Link
              href="/apply"
              className="font-semibold hover:underline transition-colors"
              style={{ color: "var(--orange)" }}
            >
              Apply to join →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
