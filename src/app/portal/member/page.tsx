"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import QRCode from "qrcode";
import {
  ArrowRight, BadgeCheck, CalendarDays, CheckCircle2, ClipboardList, Clock, Eye, ImagePlus, IndianRupee,
  Link2, LogOut, Plus, Receipt, Send, ShieldAlert, Ticket, Trash2, UserCircle, X,
} from "lucide-react";
import ScreenshotModal from "@/components/ScreenshotModal";
import { readAndCompressImage } from "@/lib/imageUpload";
import FeeDonutChart from "@/components/charts/FeeDonutChart";
import AttendanceBarChart from "@/components/charts/AttendanceBarChart";
import ProgressRing from "@/components/charts/ProgressRing";

type UserProfile = {
  id: string; name: string; email: string; regNumber: string;
  accessRole: string; designation: string; division: string;
  subTeam: string; tenure: string; contractStatus: string;
  phone: string | null; joinedAt: string;
};
type Payment = { id: string; amount: number; utrNumber: string; screenshot: string | null; status: string; notes: string | null; createdAt: string; verifiedAt: string | null; };
type Ticket  = { id: string; title: string; whatNeeded: string; whyNeeded: string; division: string; amount: number; vehicleId: string | null; status: string; createdAt: string; };
type AttendanceEntry = { presentDays14d: number; totalDaysWindow: number; attendancePct14d: number; todayPresent: boolean; todaySessionType?: string; lastPresentDate: string | null; history14d: { date: string; present: boolean; sessionType?: string }[]; };
type MemberData = {
  profile: UserProfile;
  finance: { tenureFee: number; paidTotal: number; pendingReviewTotal: number; remainingFee: number; upiId: string; qrLabel: string; payments: Payment[]; };
  attendance: AttendanceEntry;
  tickets: Ticket[];
};

type MemberTaskItem = {
  id: string;
  status: string;
  completedAt: string | null;
  createdAt: string;
  task: {
    id: string;
    title: string;
    description: string | null;
    attachments: string | null;
    deadline: string;
    priority: string;
    creator: { name: string; designation: string };
  };
};

function fmt(d: string) { return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
function fmtAmount(n: number) { return `₹${n.toLocaleString("en-IN")}`; }

function statusClass(s: string) {
  const map: Record<string, string> = {
    PENDING: "vd-badge vd-badge-yellow", VERIFIED: "vd-badge vd-badge-green",
    REJECTED: "vd-badge vd-badge-red", APPROVED: "vd-badge vd-badge-blue",
    DISBURSED: "vd-badge vd-badge-purple", APPLIED: "vd-badge vd-badge-gray",
  };
  return map[s] || "vd-badge vd-badge-gray";
}

const PANELS = [
  { id: "overview"   as const, label: "Overview",   icon: UserCircle    },
  { id: "payments"   as const, label: "Payments",   icon: IndianRupee   },
  { id: "attendance" as const, label: "Attendance", icon: CalendarDays  },
  { id: "tasks"      as const, label: "Tasks",      icon: ClipboardList },
  { id: "tickets"    as const, label: "Tickets",    icon: Ticket        },
] satisfies { id: "overview"|"payments"|"attendance"|"tasks"|"tickets"; label: string; icon: React.ElementType }[];

export default function MemberPortal() {
  const router = useRouter();
  const [data, setData] = useState<MemberData | null>(null);
  const [sessionUser, setSessionUser] = useState<{ name: string; email: string; accessRole: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePanel, setActivePanel] = useState<"overview"|"payments"|"attendance"|"tasks"|"tickets">("overview");

  const [myAssignments, setMyAssignments] = useState<MemberTaskItem[]>([]);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [dismissBanner, setDismissBanner] = useState(false);

  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState(""); const [payUtr, setPayUtr] = useState(""); const [payNotes, setPayNotes] = useState("");
  const [payScreenshot, setPayScreenshot] = useState<string | null>(null); const [payScreenshotName, setPayScreenshotName] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [previewPayment, setPreviewPayment] = useState<Payment | null>(null);
  const [payError, setPayError] = useState(""); const [paySubmitting, setPaySubmitting] = useState(false);

  const [showTicketForm, setShowTicketForm] = useState(false);
  const [tTitle, setTTitle] = useState(""); const [tWhat, setTWhat] = useState(""); const [tWhy, setTWhy] = useState(""); const [tAmount, setTAmount] = useState(""); const [tDivision, setTDivision] = useState("CV"); const [tError, setTError] = useState(""); const [tSubmitting, setTSubmitting] = useState(false);
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (!meRes.ok) { router.push("/login"); return; }
        const { user } = await meRes.json();
        if (!user) { router.push("/login"); return; }
        setSessionUser(user);
        const [memberRes, tasksRes] = await Promise.all([
          fetch("/api/portal/member", { cache: "no-store" }),
          fetch("/api/tasks", { cache: "no-store" }),
        ]);
        if (!memberRes.ok) { router.push("/login"); return; }
        setData(await memberRes.json());
        if (tasksRes.ok) { const tj = await tasksRes.json(); setMyAssignments(tj.assignments ?? []); }
      } finally { setLoading(false); }
    })();
  }, [router]);

  const handleMarkDone = async (assignmentId: string, currentStatus: string) => {
    const newStatus = currentStatus === "DONE" ? "PENDING" : "DONE";
    setMarkingId(assignmentId);
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, status: newStatus }),
    });
    if (res.ok) {
      setMyAssignments(prev => prev.map(a =>
        a.id === assignmentId
          ? { ...a, status: newStatus, completedAt: newStatus === "DONE" ? new Date().toISOString() : null }
          : a
      ));
    }
    setMarkingId(null);
  };

  useEffect(() => {
    if (!data?.finance?.upiId) return;
    const upiUri = `upi://pay?pa=${encodeURIComponent(data.finance.upiId)}&pn=${encodeURIComponent("Vayu Drifters")}&tn=${encodeURIComponent(data.finance.qrLabel || "Team Fund")}&cu=INR`;
    QRCode.toDataURL(upiUri, { width: 180, margin: 1, color: { dark: "#000000", light: "#ffffff" } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [data?.finance?.upiId, data?.finance?.qrLabel]);

  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login"); };

  const handleScreenshotSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPayError("");
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file);
      setPayScreenshot(dataUrl);
      setPayScreenshotName(file.name);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Could not process screenshot.");
    }
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault(); setPayError("");
    if (!payScreenshot) { setPayError("Please upload a screenshot of your payment."); return; }
    setPaySubmitting(true);
    try {
      const res = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount: Number(payAmount), utrNumber: payUtr, screenshot: payScreenshot, notes: payNotes }) });
      const json = await res.json();
      if (!res.ok) { setPayError(json.error || "Submission failed"); return; }
      setShowPayForm(false); setPayAmount(""); setPayUtr(""); setPayNotes(""); setPayScreenshot(null); setPayScreenshotName("");
      setData(await (await fetch("/api/portal/member", { cache: "no-store" })).json());
    } catch { setPayError("Network error. Please try again."); } finally { setPaySubmitting(false); }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault(); setTError(""); setTSubmitting(true);
    try {
      const res = await fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: tTitle, whatNeeded: tWhat, whyNeeded: tWhy, amount: Number(tAmount), division: tDivision }) });
      const json = await res.json();
      if (!res.ok) { setTError(json.error || "Failed to raise ticket"); return; }
      setShowTicketForm(false); setTTitle(""); setTWhat(""); setTWhy(""); setTAmount("");
      setData(await (await fetch("/api/portal/member", { cache: "no-store" })).json());
    } catch { setTError("Network error."); } finally { setTSubmitting(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="vd-spinner mx-auto" style={{ width: 28, height: 28 }} />
        <p className="font-mono-tech text-xs uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.3)" }}>Loading portal…</p>
      </div>
    </div>
  );

  if (!data) return null;
  const { profile, finance, attendance, tickets } = data;
  const feeProgress = finance.tenureFee > 0 ? (finance.paidTotal / finance.tenureFee) * 100 : 0;
  const pendingPayCount = finance.payments.filter(p => p.status === "PENDING").length;
  const pendingTicketCount = tickets.filter(t => t.status === "PENDING").length;
  const overdueTaskCount = myAssignments.filter(a => a.status === "PENDING" && new Date(a.task.deadline) < new Date()).length;
  const urgentAssignments = myAssignments.filter(a => {
    if (a.status === "DONE") return false;
    return (new Date(a.task.deadline).getTime() - Date.now()) <= 48 * 3600000;
  });

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">

      {/* ── Portal Header ──────────────────────────────────────────────── */}
      <header className="vd-portal-header px-5 h-14 flex items-center justify-between gap-4">
        {/* Left brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative w-7 h-7 shrink-0">
            <Image src="/newlogo.png" alt="VD" fill className="object-contain" />
          </div>
          <div>
            <div className="font-mono-tech text-[0.55rem] uppercase tracking-widest" style={{ color: "#FF4F00" }}>Member Portal</div>
            <div className="font-display font-black text-sm leading-tight">{profile.name}</div>
          </div>
          {/* Orange accent stripe */}
          <div className="hidden sm:block h-5 w-px mx-1" style={{ background: "rgba(255,79,0,0.3)" }} />
          <div className="hidden sm:flex items-center gap-2 font-mono-tech text-[0.6rem]" style={{ color: "rgba(255,255,255,0.4)" }}>
            <span style={{ color: "#FF4F00" }}>{profile.regNumber}</span>
            <span>·</span>
            <span>{profile.division}</span>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {sessionUser?.accessRole === "ADMIN" && (
            <a href="/portal/admin" className="vd-btn vd-btn-primary vd-btn-xs hidden sm:flex items-center gap-1.5">
              Admin View <ArrowRight className="w-3 h-3" />
            </a>
          )}
          <button onClick={logout} className="vd-btn vd-btn-ghost vd-btn-xs flex items-center gap-1.5">
            <LogOut className="w-3 h-3" /> Logout
          </button>
        </div>
      </header>

      {/* ── Tab Bar ────────────────────────────────────────────────────── */}
      <div className="vd-tab-bar">
        {PANELS.map(({ id, label, icon: Icon }) => {
          const badge = id === "payments" ? pendingPayCount : id === "tickets" ? pendingTicketCount : id === "tasks" ? overdueTaskCount : 0;
          return (
            <button
              key={id}
              onClick={() => setActivePanel(id)}
              className="vd-tab"
              data-active={activePanel === id ? "true" : "false"}
            >
              <Icon className="w-3 h-3" />
              {label}
              {badge > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-sm text-[0.5rem] font-black"
                  style={{ background: "#FF4F00", color: "#000" }}>
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Deadline Warning Banner ────────────────────────────────────── */}
      {!dismissBanner && urgentAssignments.length > 0 && (
        <div className="mx-5 mt-3 flex items-center justify-between gap-3 px-4 py-2.5"
          style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 6 }}>
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: "#f87171" }} />
            <span className="font-mono-tech text-[0.6rem] uppercase tracking-wider truncate" style={{ color: "#f87171" }}>
              {overdueTaskCount > 0 ? `${overdueTaskCount} task${overdueTaskCount > 1 ? "s" : ""} overdue` : ""}
              {overdueTaskCount > 0 && urgentAssignments.length > overdueTaskCount ? " · " : ""}
              {urgentAssignments.length - overdueTaskCount > 0
                ? `${urgentAssignments.length - overdueTaskCount} task${urgentAssignments.length - overdueTaskCount > 1 ? "s" : ""} due within 48h`
                : ""}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={() => setActivePanel("tasks")}
              className="font-mono-tech text-[0.55rem] uppercase tracking-wider hover:text-white transition-colors whitespace-nowrap"
              style={{ color: "#f87171" }}>
              View Tasks →
            </button>
            <button onClick={() => setDismissBanner(true)} style={{ color: "rgba(255,255,255,0.3)" }}>
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* ── Content ────────────────────────────────────────────────────── */}
      <main className="flex-1 p-5 max-w-5xl mx-auto w-full">

        {/* OVERVIEW */}
        {activePanel === "overview" && (
          <div className="space-y-5 pt-1">
            {/* Profile card */}
            <div className="vd-card p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="vd-eyebrow text-[0.55rem] mb-2">Member Profile</div>
                  <h2 className="font-display font-black text-2xl uppercase">{profile.name}</h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                    <span className="font-mono-tech text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>{profile.regNumber}</span>
                    <span className="font-mono-tech text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>{profile.email}</span>
                  </div>
                </div>
                <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[0.6rem] uppercase tracking-wider ${
                  profile.contractStatus === "ACTIVE" ? "vd-badge vd-badge-green" : "vd-badge vd-badge-gray"
                }`}>
                  <BadgeCheck className="w-3 h-3" />
                  {profile.contractStatus}
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { l: "Role",     v: profile.designation },
                  { l: "Division", v: profile.division    },
                  { l: "Sub-Team", v: profile.subTeam     },
                  { l: "Tenure",   v: profile.tenure      },
                ].map(({ l, v }) => (
                  <div key={l} className="vd-inset p-3">
                    <div className="vd-eyebrow text-[0.5rem] mb-1">{l}</div>
                    <div className="text-sm font-semibold text-white">{v}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fee overview */}
            <div className="vd-card p-6">
              <div className="vd-eyebrow text-[0.55rem] mb-5">{profile.division} Division — Tenure Fee</div>
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <FeeDonutChart paid={finance.paidTotal} remaining={finance.remainingFee} size={160} />
                <div className="flex flex-col gap-5 flex-1">
                  <div className="flex gap-6 justify-center sm:justify-start">
                    <ProgressRing value={feeProgress} label="Paid" size={88} color="#34d399" />
                    <ProgressRing value={attendance?.attendancePct14d ?? 0} label="Attendance" size={88} color="#FF4F00" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { l: "Total Fee",  v: fmtAmount(finance.tenureFee),   color: "rgba(255,255,255,0.8)" },
                      { l: "Paid",       v: fmtAmount(finance.paidTotal),   color: "#34d399" },
                      { l: "Remaining",  v: fmtAmount(finance.remainingFee), color: finance.remainingFee > 0 ? "#FF4F00" : "#34d399" },
                    ].map(({ l, v, color }) => (
                      <div key={l} className="vd-inset p-3 text-center">
                        <div className="font-mono-tech text-[0.5rem] uppercase tracking-wider mb-1" style={{ color: "rgba(255,255,255,0.3)" }}>{l}</div>
                        <div className="font-display font-black text-base uppercase" style={{ color }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {finance.pendingReviewTotal > 0 && (
                    <div className="vd-notice-orange text-xs font-mono-tech flex items-center gap-2">
                      <span style={{ color: "#FF4F00" }}>⏳</span>
                      {fmtAmount(finance.pendingReviewTotal)} pending admin verification
                    </div>
                  )}
                  <div className="flex items-center justify-between font-mono-tech text-[0.6rem]" style={{ color: "rgba(255,255,255,0.3)" }}>
                    <span>UPI: {finance.upiId}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => { setActivePanel("payments"); setShowPayForm(true); }}
                className="vd-btn vd-btn-primary vd-btn-sm mt-5 flex items-center gap-1.5"
              >
                <Plus className="w-3 h-3" /> Submit Payment
              </button>
            </div>

            {/* Quick attendance */}
            <div className="vd-card p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="vd-eyebrow text-[0.55rem]">My Attendance — Rolling 14 Days</div>
                <button onClick={() => setActivePanel("attendance")}
                  className="font-mono-tech text-[0.6rem] uppercase tracking-widest flex items-center gap-1 transition-colors hover:text-white"
                  style={{ color: "rgba(255,255,255,0.4)" }}>
                  Full Log <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="flex items-center gap-5 mb-5">
                <div className="text-center shrink-0">
                  <div className="vd-stat-num text-4xl">{attendance?.presentDays14d ?? 0}</div>
                  <div className="font-mono-tech text-[0.5rem] uppercase tracking-wider mt-1" style={{ color: "rgba(255,255,255,0.3)" }}>/ 14 days</div>
                </div>
                <div className="flex-1">
                  <div className="font-mono-tech text-xs mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>
                    {attendance?.attendancePct14d ?? 0}% present — last 2 weeks
                  </div>
                  {attendance?.lastPresentDate && (
                    <div className="font-mono-tech text-[0.6rem]" style={{ color: "rgba(255,255,255,0.25)" }}>
                      Last present: {fmt(attendance.lastPresentDate)}
                    </div>
                  )}
                </div>
              </div>
              {attendance?.history14d?.length > 0 && (
                <AttendanceBarChart days={attendance.history14d} />
              )}
            </div>
          </div>
        )}

        {/* PAYMENTS */}
        {activePanel === "payments" && (
          <div className="space-y-5 pt-1">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-black text-xl uppercase">My Payments</h2>
              <button onClick={() => setShowPayForm(!showPayForm)} className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-1.5">
                <Plus className="w-3 h-3" /> New Payment
              </button>
            </div>

            {showPayForm && (
              <div className="vd-card p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="vd-eyebrow text-[0.55rem]">Submit Payment</div>
                  <button onClick={() => setShowPayForm(false)} className="text-white/40 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <div className="vd-inset p-4 flex flex-col sm:flex-row items-center gap-4">
                  {qrDataUrl && (
                    <div className="shrink-0 bg-white p-2 rounded">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrDataUrl} alt="Team UPI QR Code" className="w-28 h-28 object-contain" />
                    </div>
                  )}
                  <div className="font-mono-tech text-xs space-y-1 text-center sm:text-left">
                    <div className="text-white/80">UPI ID: <span className="select-all" style={{ color: "#FF4F00" }}>{finance.upiId}</span></div>
                    <div style={{ color: "rgba(255,255,255,0.4)" }}>{finance.qrLabel}</div>
                    <div style={{ color: "rgba(255,255,255,0.35)" }}>Scan the QR code to pay, then enter your UTR ID and upload the payment screenshot below.</div>
                  </div>
                </div>
                <form onSubmit={submitPayment} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="vd-label">Amount Paid (₹)</label>
                      <input type="number" required min="1" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="5000" className="vd-input" />
                    </div>
                    <div>
                      <label className="vd-label">UTR / Transaction ID</label>
                      <input required value={payUtr} onChange={(e) => setPayUtr(e.target.value.toUpperCase())} placeholder="UTR4190283711" className="vd-input font-mono-tech" />
                    </div>
                  </div>
                  <div>
                    <label className="vd-label">Payment Screenshot *</label>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                      <label className="vd-btn vd-btn-ghost vd-btn-sm flex items-center gap-2 cursor-pointer">
                        <ImagePlus className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                        <span>{payScreenshot ? "Change Screenshot" : "Upload Screenshot"}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleScreenshotSelect}
                          className="hidden"
                        />
                      </label>
                      {payScreenshotName && (
                        <span className="font-mono-tech text-[0.65rem] truncate max-w-xs" style={{ color: "rgba(255,255,255,0.6)" }}>
                          {payScreenshotName}
                        </span>
                      )}
                    </div>
                    {payScreenshot && (
                      <div className="mt-3 relative inline-block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={payScreenshot}
                          alt="Uploaded payment preview"
                          className="h-28 w-auto rounded border border-white/15 object-contain bg-black"
                        />
                        <button
                          type="button"
                          onClick={() => { setPayScreenshot(null); setPayScreenshotName(""); }}
                          aria-label="Remove screenshot"
                          className="absolute -top-2 -right-2 rounded-full bg-black border border-white/20 p-1 text-white/70 hover:text-white"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="vd-label">Notes (optional)</label>
                    <input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="e.g. Installment 1 — EV Battery Fund" className="vd-input" />
                  </div>
                  {payError && <div className="vd-notice-red text-xs">{payError}</div>}
                  <button type="submit" disabled={paySubmitting} className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-1.5 disabled:opacity-60">
                    {paySubmitting ? <><div className="vd-spinner vd-spinner-sm" /> Submitting…</> : <><Send className="w-3 h-3" /> Submit for Verification</>}
                  </button>
                </form>
              </div>
            )}

            <div className="vd-card overflow-hidden">
              <div className="p-4 flex items-center gap-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <Receipt className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                <span className="font-mono-tech text-[0.6rem] uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>Payment History</span>
              </div>
              {finance.payments.length === 0 ? (
                <div className="p-10 text-center font-mono-tech text-xs uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>No payments submitted yet</div>
              ) : (
                <div>
                  {finance.payments.map((p) => (
                    <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                      <div className="flex items-center gap-3 min-w-0">
                        {p.screenshot && (
                          <button
                            type="button"
                            onClick={() => setPreviewPayment(p)}
                            className="shrink-0 w-12 h-12 rounded overflow-hidden border border-white/15 hover:border-[#FF4F00] transition-colors"
                            title="View payment screenshot"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.screenshot} alt={`UTR ${p.utrNumber}`} className="w-full h-full object-cover" />
                          </button>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-white">{fmtAmount(p.amount)}</div>
                          <div className="font-mono-tech text-[0.6rem] mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>UTR: {p.utrNumber}</div>
                          {p.notes && <div className="text-xs mt-0.5 truncate" style={{ color: "rgba(255,255,255,0.3)" }}>{p.notes}</div>}
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                        <span className={statusClass(p.status)}>{p.status}</span>
                        {p.screenshot && (
                          <button
                            type="button"
                            onClick={() => setPreviewPayment(p)}
                            className="font-mono-tech text-[0.6rem] inline-flex items-center gap-1 hover:underline"
                            style={{ color: "#FF4F00" }}
                          >
                            <Eye className="w-3 h-3" /> Screenshot
                          </button>
                        )}
                        <div className="font-mono-tech text-[0.55rem]" style={{ color: "rgba(255,255,255,0.25)" }}>{fmt(p.createdAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <ScreenshotModal
              src={previewPayment?.screenshot ?? null}
              title={previewPayment ? `${fmtAmount(previewPayment.amount)} — UTR ${previewPayment.utrNumber}` : undefined}
              subtitle={previewPayment?.notes ?? undefined}
              status={previewPayment?.status}
              onClose={() => setPreviewPayment(null)}
            />
          </div>
        )}

        {/* ATTENDANCE */}
        {activePanel === "attendance" && (
          <div className="space-y-5 pt-1">
            <h2 className="font-display font-black text-xl uppercase">My Attendance</h2>
            <div className="vd-card p-6 space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { l: "Present (14d)", v: attendance?.presentDays14d ?? 0, cls: "vd-stat-num text-3xl" },
                  { l: "Rate",          v: `${attendance?.attendancePct14d ?? 0}%`, cls: "font-display font-black text-3xl uppercase text-white" },
                  { l: "Today",
                    v: attendance?.todayPresent ? "Present" : "Absent",
                    cls: `font-display font-black text-xl uppercase ${attendance?.todayPresent ? "text-emerald-400" : "text-white/40"}` },
                ].map(({ l, v, cls }) => (
                  <div key={l} className="vd-inset p-4 text-center">
                    <div className="font-mono-tech text-[0.55rem] uppercase tracking-wider mb-2" style={{ color: "rgba(255,255,255,0.35)" }}>{l}</div>
                    <div className={cls}>{v}</div>
                    {l === "Today" && attendance?.todaySessionType && (
                      <div className="font-mono-tech text-[0.55rem] uppercase tracking-widest mt-1" style={{ color: "#FF4F00" }}>
                        {attendance.todaySessionType}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* 14-day grid */}
              <div>
                <div className="vd-eyebrow text-[0.55rem] mb-3">14-Day History</div>
                <div className="grid grid-cols-7 gap-1.5">
                  {(attendance?.history14d ?? []).map((day) => (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.present ? "Present" : "Absent"} (${day.sessionType || "MEETING"})`}
                      className="aspect-square flex flex-col items-center justify-center"
                      style={{
                        background: day.present ? "#FF4F00" : "rgba(255,255,255,0.05)",
                        border: day.present ? "none" : "1px solid rgba(255,255,255,0.08)"
                      }}
                    >
                      <div className="font-mono-tech text-[0.55rem] text-center leading-none">
                        <div className={day.present ? "text-black font-bold" : "text-white/30"}>
                          {new Date(day.date).getDate()}
                        </div>
                        <div className={day.present ? "text-black/60" : "text-white/20"}>
                          {new Date(day.date).toLocaleString("en", { weekday: "short" }).slice(0, 2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-5 mt-3 font-mono-tech text-[0.6rem]" style={{ color: "rgba(255,255,255,0.3)" }}>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3" style={{ background: "#FF4F00" }} />Present</div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)" }} />Absent</div>
                </div>
              </div>

              <div className="flex items-start gap-2 font-mono-tech text-xs pt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.35)" }}>
                <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#FF4F00" }} />
                Attendance is marked by Admin. Contact your Team Manager to dispute any inaccuracies.
              </div>
            </div>
          </div>
        )}

        {/* TASKS */}
        {activePanel === "tasks" && (
          <div className="space-y-5 pt-1">
            <h2 className="font-display font-black text-xl uppercase">My Tasks</h2>

            {myAssignments.length === 0 ? (
              <div className="vd-card p-12 flex flex-col items-center gap-3">
                <ClipboardList className="w-10 h-10" style={{ color: "rgba(255,255,255,0.08)" }} />
                <p className="font-mono-tech text-xs uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.2)" }}>
                  No tasks assigned to you yet
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {([
                  { label: "Overdue",   color: "#f87171",
                    items: myAssignments.filter(a => a.status === "PENDING" && new Date(a.task.deadline) < new Date()) },
                  { label: "Upcoming",  color: "#FF4F00",
                    items: myAssignments.filter(a => a.status === "PENDING" && new Date(a.task.deadline) >= new Date()) },
                  { label: "Completed", color: "#34d399",
                    items: myAssignments.filter(a => a.status === "DONE") },
                ]).map(({ label, color, items }) => {
                  if (!items.length) return null;
                  return (
                    <div key={label} className="space-y-2">
                      <div className="flex items-center gap-2 font-mono-tech text-[0.55rem] uppercase tracking-widest" style={{ color }}>
                        <div style={{ width: 18, height: 1, background: color, opacity: 0.6 }} />
                        {label} <span style={{ opacity: 0.5 }}>({items.length})</span>
                      </div>
                      {items.map(a => {
                        const dl = new Date(a.task.deadline);
                        const msLeft = dl.getTime() - Date.now();
                        const daysLeft = Math.round(msLeft / 86400000);
                        const isOver = msLeft < 0;
                        const isDone = a.status === "DONE";
                        type PC = { border: string; text: string; bg: string };
                        const prioMap: Record<string, PC> = {
                          LOW:    { border: "rgba(255,255,255,0.15)", text: "rgba(255,255,255,0.4)",  bg: "rgba(255,255,255,0.03)" },
                          NORMAL: { border: "rgba(96,165,250,0.5)",   text: "#60a5fa",               bg: "rgba(96,165,250,0.08)"  },
                          HIGH:   { border: "rgba(251,146,60,0.5)",   text: "#fb923c",               bg: "rgba(251,146,60,0.08)"  },
                          URGENT: { border: "rgba(248,113,113,0.5)",  text: "#f87171",               bg: "rgba(248,113,113,0.08)" },
                        };
                        const pc = prioMap[a.task.priority] ?? prioMap.LOW;
                        const dColor = isOver ? "#f87171" : daysLeft <= 1 ? "#fb923c" : daysLeft <= 3 ? "#fbbf24" : "rgba(255,255,255,0.4)";
                        const dLabel = isOver ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? "Due today" : `in ${daysLeft}d`;
                        const atts = a.task.attachments
                          ? (JSON.parse(a.task.attachments) as { type: string; name: string; url?: string }[])
                          : ([] as { type: string; name: string; url?: string }[]);
                        return (
                          <div key={a.id} className="vd-card overflow-hidden" style={{ borderLeft: `3px solid ${pc.border}` }}>
                            <div className="p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <span className="font-semibold text-sm text-white">{a.task.title}</span>
                                    <span className="font-mono-tech text-[0.5rem] uppercase tracking-wider px-1.5 py-0.5"
                                      style={{ border: `1px solid ${pc.border}`, color: pc.text, background: pc.bg, borderRadius: 3 }}>
                                      {a.task.priority}
                                    </span>
                                    {!isDone && (
                                      <span className="font-mono-tech text-[0.5rem] uppercase tracking-wider" style={{ color: dColor }}>
                                        ⏱ {dLabel}
                                      </span>
                                    )}
                                  </div>
                                  {a.task.description && (
                                    <p className="text-xs mb-2 leading-relaxed" style={{ color: "rgba(255,255,255,0.5)" }}>
                                      {a.task.description}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-tech text-[0.55rem]" style={{ color: "rgba(255,255,255,0.3)" }}>
                                    <span>By {a.task.creator.name} · {a.task.creator.designation}</span>
                                    <span>Due {dl.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                                    {isDone && a.completedAt && (
                                      <span style={{ color: "#34d399" }}>
                                        Completed {new Date(a.completedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                                      </span>
                                    )}
                                    {atts.map((att, ai) => (
                                      <a key={ai} href={att.url} target="_blank" rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                                        style={{ color: "#FF4F00" }}>
                                        <Link2 className="w-3 h-3" />{att.name}
                                      </a>
                                    ))}
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleMarkDone(a.id, a.status)}
                                  disabled={markingId === a.id}
                                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 font-mono-tech text-[0.55rem] uppercase tracking-wider transition-all disabled:opacity-60"
                                  style={{
                                    border: `1px solid ${isDone ? "rgba(52,211,153,0.4)" : "rgba(255,79,0,0.4)"}`,
                                    color: isDone ? "#34d399" : "#FF4F00",
                                    background: isDone ? "rgba(52,211,153,0.08)" : "rgba(255,79,0,0.08)",
                                    borderRadius: 4,
                                  }}>
                                  {markingId === a.id ? (
                                    <div className="vd-spinner vd-spinner-sm" />
                                  ) : isDone ? (
                                    <><CheckCircle2 className="w-3 h-3" /> Done</>
                                  ) : (
                                    <><Clock className="w-3 h-3" /> Mark Done</>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TICKETS */}
        {activePanel === "tickets" && (
          <div className="space-y-5 pt-1">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-black text-xl uppercase">Funding Tickets</h2>
              <button onClick={() => { setShowTicketForm(!showTicketForm); setTDivision(profile.division || "CV"); setTError(""); }} className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-1.5">
                <Plus className="w-3 h-3" /> New Ticket
              </button>
            </div>

            {showTicketForm && (
              <div className="vd-card p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="vd-eyebrow text-[0.55rem]">Raise Funding Ticket</div>
                  <button onClick={() => setShowTicketForm(false)} className="text-white/40 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <form onSubmit={submitTicket} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="vd-label">Title</label>
                      <input required value={tTitle} onChange={(e) => setTTitle(e.target.value)} placeholder="e.g. Rear Slick Tyres Set" className="vd-input" />
                    </div>
                    <div>
                      <label className="vd-label">Division</label>
                      <select value={tDivision} onChange={(e) => setTDivision(e.target.value)} className="vd-select">
                        <option value="CV">CV — Combustion Vehicle</option>
                        <option value="EV">EV — Electric Vehicle</option>
                        <option value="Corporate">Corporate</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="vd-label">What is Needed?</label>
                    <input required value={tWhat} onChange={(e) => setTWhat(e.target.value)} placeholder="Specific item or service" className="vd-input" />
                  </div>
                  <div>
                    <label className="vd-label">Why is it Needed?</label>
                    <textarea required rows={2} value={tWhy} onChange={(e) => setTWhy(e.target.value)} placeholder="Justification / impact on the kart" className="vd-textarea" />
                  </div>
                  <div>
                    <label className="vd-label">Amount Required (₹)</label>
                    <input type="number" required min="1" value={tAmount} onChange={(e) => setTAmount(e.target.value)} placeholder="14500" className="vd-input" />
                  </div>
                  {tError && <div className="vd-notice-red text-xs">{tError}</div>}
                  <button type="submit" disabled={tSubmitting} className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-1.5 disabled:opacity-60">
                    {tSubmitting ? <><div className="vd-spinner vd-spinner-sm" /> Raising…</> : <><Send className="w-3 h-3" /> Raise Ticket</>}
                  </button>
                </form>
              </div>
            )}

            <div className="vd-card overflow-hidden">
              <div className="p-4 flex items-center gap-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <Ticket className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                <span className="font-mono-tech text-[0.6rem] uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>Ticket History</span>
              </div>
              {tickets.length === 0 ? (
                <div className="p-10 text-center font-mono-tech text-xs uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>No tickets raised yet</div>
              ) : (
                <div>
                  {tickets.map((t) => {
                    const isExpanded = expandedTicketId === t.id;
                    return (
                      <div key={t.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                        <button
                          onClick={() => setExpandedTicketId(isExpanded ? null : t.id)}
                          className="w-full text-left px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="font-semibold text-sm text-white">{t.title}</span>
                                <span className={statusClass(t.status)}>{t.status}</span>
                                <span className="font-mono-tech text-[0.5rem] opacity-30">{isExpanded ? "▲ collapse" : "▼ details"}</span>
                              </div>
                              <div className="text-xs truncate" style={{ color: "rgba(255,255,255,0.35)" }}>{t.whatNeeded}</div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-display font-black text-base uppercase" style={{ color: "#FF4F00" }}>{fmtAmount(t.amount)}</div>
                              <div className="font-mono-tech text-[0.55rem] mt-1" style={{ color: "rgba(255,255,255,0.25)" }}>{fmt(t.createdAt)}</div>
                            </div>
                          </div>
                        </button>
                        {isExpanded && (
                          <div className="px-5 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,79,0,0.02)" }}>
                            <div className="pl-3 mt-3 space-y-3" style={{ borderLeft: "2px solid rgba(255,79,0,0.3)" }}>
                              <div>
                                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest mb-1" style={{ color: "rgba(255,255,255,0.3)" }}>What is Needed</div>
                                <div className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.75)" }}>{t.whatNeeded}</div>
                              </div>
                              <div>
                                <div className="font-mono-tech text-[0.5rem] uppercase tracking-widest mb-1" style={{ color: "rgba(255,255,255,0.3)" }}>Why is it Needed</div>
                                <div className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{t.whyNeeded}</div>
                              </div>
                              <div className="font-mono-tech text-[0.55rem]" style={{ color: "rgba(255,255,255,0.25)" }}>
                                {t.division} Division · Raised {fmt(t.createdAt)}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
