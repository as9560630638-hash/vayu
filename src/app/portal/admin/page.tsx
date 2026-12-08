"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  IndianRupee,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Ticket,
  UserCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import ScreenshotModal from "@/components/ScreenshotModal";
import FeeDonutChart from "@/components/charts/FeeDonutChart";
import TeamAttendanceChart from "@/components/charts/TeamAttendanceChart";
import ProgressRing from "@/components/charts/ProgressRing";

// ─── Types ───────────────────────────────────────────────────────────────────

type UserSummary = {
  id: string;
  name: string;
  email: string;
  regNumber: string;
  accessRole: string;
  designation: string;
  division: string;
  subTeam: string;
  tenure: string;
  contractStatus: string;
  phone: string | null;
  isWhitelisted: boolean;
  joinedAt: string;
  totalFee: number;
  paidTotal: number;
  remaining: number;
};

type FeeConfig = {
  division: string;
  tenureFee: number;
  description: string;
  upiId: string;
  qrLabel: string;
};

type Payment = {
  id: string;
  amount: number;
  utrNumber: string;
  screenshot: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  verifiedAt: string | null;
  user: { name: string; email: string; regNumber: string; division: string };
};

type FundingTicket = {
  id: string;
  title: string;
  whatNeeded: string;
  whyNeeded: string;
  division: string;
  amount: number;
  vehicleId: string | null;
  status: string;
  createdAt: string;
  requestedBy: { name: string; email: string; regNumber: string; division: string };
};

type VehiclePart = {
  id: string;
  partName: string;
  category: string;
  quantity: number;
  cost: number;
  vendor: string | null;
  purchasedAt: string;
};

type Vehicle = {
  id: string;
  code: string;
  name: string;
  division: string;
  season: string;
  status: string;
  parts: VehiclePart[];
};

type Application = {
  id: string;
  fullName: string;
  regNumber: string;
  email: string;
  phone: string;
  yearOfStudy: string;
  division: string;
  subTeam: string;
  motivation: string;
  status: string;
  createdAt: string;
  emailLog: string | null;
};

type Stats = {
  totalMembers: number;
  totalPendingFees: number;
  pendingPayments: number;
  pendingTickets: number;
  newApplications: number;
  totalVehicles: number;
};

type AdminData = {
  users: UserSummary[];
  feeConfigs: FeeConfig[];
  payments: Payment[];
  tickets: FundingTicket[];
  vehicles: Vehicle[];
  applications: Application[];
  stats: Stats;
};

type RosterEntry = {
  id: string;
  name: string;
  regNumber: string;
  accessRole: string;
  designation: string;
  division: string;
  subTeam: string;
  rank: number;
  presentDays14d: number;
  attendancePct14d: number;
  todayPresent: boolean;
  todayOverridden: boolean;
  defaultPresent: boolean;
  lastPresentDate: string | null;
  history14d?: Array<{ date: string; present: boolean; overridden: boolean }>;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayIST() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtAmount(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

const STATUS_BADGE: Record<string, string> = {
  PENDING:     "vd-badge vd-badge-yellow",
  VERIFIED:    "vd-badge vd-badge-green",
  REJECTED:    "vd-badge vd-badge-red",
  APPROVED:    "vd-badge vd-badge-blue",
  DISBURSED:   "vd-badge vd-badge-purple",
  APPLIED:     "vd-badge vd-badge-gray",
  SHORTLISTED: "vd-badge vd-badge-blue",
  SELECTED:    "vd-badge vd-badge-green",
  TESTING:     "vd-badge vd-badge-blue",
  IN_BUILD:    "vd-badge vd-badge-yellow",
};

// ─── Attendance Toggle ────────────────────────────────────────────────────────

function AttendanceSlider({
  present, disabled, onToggle,
}: { present: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      title={present ? "Click to mark Absent" : "Click to mark Present"}
      data-on={String(present)}
      className={`vd-toggle h-7 w-28 ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <div className="vd-toggle-track" />
      <span className="vd-toggle-label">P</span>
      <span className="vd-toggle-label">A</span>
      {disabled && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="vd-spinner vd-spinner-sm" />
        </div>
      )}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

type TabId = "overview" | "attendance" | "members" | "payments" | "fees" | "tickets" | "vehicles" | "applications";

export default function AdminPortal() {
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<{ name: string; designation: string; email: string } | null>(null);
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [attendanceDate, setAttendanceDate] = useState(todayIST());
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [payFilter, setPayFilter] = useState<string>("ALL");
  const [previewPayment, setPreviewPayment] = useState<Payment | null>(null);
  const [appFilter, setAppFilter] = useState<string>("ALL");

  const [editingFee, setEditingFee] = useState<string | null>(null);
  const [feeEditVal, setFeeEditVal] = useState("");
  const [feeSaving, setFeeSaving] = useState(false);

  const [addPartVehicleId, setAddPartVehicleId] = useState<string | null>(null);
  const [partName, setPartName] = useState("");
  const [partCat, setPartCat] = useState("");
  const [partQty, setPartQty] = useState("1");
  const [partCost, setPartCost] = useState("");
  const [partVendor, setPartVendor] = useState("");
  const [partSaving, setPartSaving] = useState(false);

  const teamDays14d = useMemo(() => {
    if (!roster.length || !roster[0].history14d?.length) return [];
    return roster[0].history14d.map(({ date }) => ({
      date,
      presentCount: roster.reduce((cnt, r) => cnt + (r.history14d?.find(h => h.date === date)?.present ? 1 : 0), 0),
      totalCount: roster.length,
    }));
  }, [roster]);

  const fetchAttendance = useCallback(async (date: string) => {
    const res = await fetch(`/api/attendance?date=${date}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setRoster(json.roster ?? []);
    }
  }, []);

  const fetchAdminData = useCallback(async () => {
    const res = await fetch("/api/portal/admin", { cache: "no-store" });
    if (res.ok) setAdminData(await res.json());
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (!meRes.ok) { router.push("/login"); return; }
        const { user, authenticated } = await meRes.json();
        if (!authenticated || user?.accessRole !== "ADMIN") { router.push("/portal/member"); return; }
        setSessionUser(user);
        await Promise.all([fetchAdminData(), fetchAttendance(attendanceDate)]);
      } finally {
        setLoading(false);
      }
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const handleToggle = async (userId: string, present: boolean) => {
    setTogglingId(userId);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, date: attendanceDate, present }),
      });
      if (res.ok) {
        const json = await res.json();
        setRoster(json.roster ?? []);
      }
    } finally {
      setTogglingId(null);
    }
  };

  const changeDate = async (offset: number) => {
    const d = new Date(attendanceDate);
    d.setDate(d.getDate() + offset);
    const nd = d.toISOString().slice(0, 10);
    setAttendanceDate(nd);
    await fetchAttendance(nd);
  };

  const handlePaymentAction = async (id: string, status: "VERIFIED" | "REJECTED") => {
    const res = await fetch("/api/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await fetchAdminData();
  };

  const handleTicketAction = async (id: string, status: string) => {
    const res = await fetch("/api/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await fetchAdminData();
  };

  const handleAppStatus = async (id: string, status: string) => {
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateApplicationStatus", id, status }),
    });
    if (res.ok) await fetchAdminData();
  };

  const saveFee = async (division: string) => {
    setFeeSaving(true);
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateFee", division, tenureFee: Number(feeEditVal) }),
    });
    if (res.ok) { await fetchAdminData(); setEditingFee(null); setFeeEditVal(""); }
    setFeeSaving(false);
  };

  const addPart = async (vehicleId: string) => {
    setPartSaving(true);
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addVehiclePart",
        vehicleId,
        partName,
        category: partCat,
        quantity: Number(partQty),
        cost: Number(partCost),
        vendor: partVendor || null,
      }),
    });
    if (res.ok) {
      await fetchAdminData();
      setAddPartVehicleId(null);
      setPartName(""); setPartCat(""); setPartQty("1"); setPartCost(""); setPartVendor("");
    }
    setPartSaving(false);
  };

  const TABS: { id: TabId; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: "overview",      label: "Overview",      icon: Shield },
    { id: "attendance",    label: "Attendance",    icon: CalendarDays },
    { id: "members",       label: "Members",       icon: Users },
    { id: "payments",      label: "Payments",      icon: IndianRupee,  badge: adminData?.stats.pendingPayments },
    { id: "fees",          label: "Fees",          icon: BadgeCheck },
    { id: "tickets",       label: "Tickets",       icon: Ticket,       badge: adminData?.stats.pendingTickets },
    { id: "vehicles",      label: "Vehicles",      icon: Car },
    { id: "applications",  label: "Applications",  icon: FileText,     badge: adminData?.stats.newApplications },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="vd-spinner mx-auto" style={{ width: 32, height: 32, borderWidth: 2 }} />
          <p className="font-mono-tech text-xs uppercase tracking-widest" style={{ color: "var(--gray-2)" }}>
            Loading admin portal…
          </p>
        </div>
      </div>
    );
  }

  const stats = adminData?.stats;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">

      {/* ─── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="vd-portal-header px-4 sm:px-6">
        {/* Orange racing stripe */}
        <div className="h-[2px]" style={{ background: "linear-gradient(90deg,#FF4F00,rgba(255,79,0,0.3) 70%,transparent)" }} />
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <div className="relative w-7 h-7 shrink-0">
              <Image src="/newlogo.png" alt="VD" fill className="object-contain" />
            </div>
            <div>
              <div className="vd-eyebrow text-[0.55rem]">Admin Portal</div>
              <div className="font-display font-black text-sm uppercase leading-tight text-white">{sessionUser?.name}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block font-mono-tech text-[0.6rem] uppercase tracking-widest" style={{ color: "var(--gray-2)" }}>
              {sessionUser?.designation}
            </div>
            <button
              onClick={fetchAdminData}
              title="Refresh data"
              className="p-1.5 transition-colors"
              style={{ color: "var(--gray-2)", border: "1px solid var(--border-dim)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--gray-2)")}
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={logout}
              className="vd-btn vd-btn-ghost vd-btn-xs flex items-center gap-1.5"
            >
              <LogOut className="w-3 h-3" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ─── TAB BAR ─────────────────────────────────────────────────────────── */}
      <div className="vd-tab-bar">
        {TABS.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            data-active={activeTab === id ? "true" : "false"}
            className="vd-tab"
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {badge !== undefined && badge > 0 && (
              <span className="ml-0.5 font-mono-tech text-[0.55rem] font-black px-1.5 py-0.5"
                style={{ background: "#FF4F00", color: "#000" }}>
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ─── CONTENT ─────────────────────────────────────────────────────────── */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl mx-auto w-full">

        {/* ═══ OVERVIEW ════════════════════════════════════════════════════════ */}
        {activeTab === "overview" && stats && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="vd-eyebrow mb-1">Command Center</div>
                <h2 className="vd-heading text-2xl">Dashboard Overview</h2>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: "Members",     value: stats.totalMembers,                    icon: Users,       accent: false },
                { label: "Pending Fees", value: fmtAmount(stats.totalPendingFees),    icon: IndianRupee, accent: true  },
                { label: "Pay Queue",   value: stats.pendingPayments,                 icon: AlertCircle, accent: false },
                { label: "Open Tickets", value: stats.pendingTickets,                 icon: Ticket,      accent: false },
                { label: "Applications", value: stats.newApplications,                icon: FileText,    accent: false },
                { label: "Vehicles",    value: stats.totalVehicles,                   icon: Car,         accent: false },
              ].map(({ label, value, icon: Icon, accent }) => (
                accent ? (
                  <div key={label} className="vd-spin-card col-span-1">
                    <div className="vd-spin-card-inner p-4 flex flex-col gap-2">
                      <Icon className="w-4 h-4" style={{ color: "#FF4F00" }} />
                      <div className="vd-stat-num text-xl">{value}</div>
                      <div className="font-mono-tech text-[0.55rem] uppercase tracking-wider" style={{ color: "var(--gray-2)" }}>{label}</div>
                    </div>
                  </div>
                ) : (
                  <div key={label} className="vd-card p-4 flex flex-col gap-2">
                    <Icon className="w-4 h-4" style={{ color: "var(--gray-1)" }} />
                    <div className="font-display font-black text-xl italic text-white">{value}</div>
                    <div className="font-mono-tech text-[0.55rem] uppercase tracking-wider" style={{ color: "var(--gray-2)" }}>{label}</div>
                  </div>
                )
              ))}
            </div>

            {/* Quick actions */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: "Mark Attendance",     tab: "attendance"   as TabId, icon: CalendarDays },
                { label: "Verify Payments",     tab: "payments"     as TabId, icon: CheckCircle2 },
                { label: "Manage Tickets",      tab: "tickets"      as TabId, icon: Ticket },
                { label: "Review Applications", tab: "applications" as TabId, icon: UserCheck },
              ].map(({ label, tab, icon: Icon }) => (
                <button
                  key={label}
                  onClick={() => setActiveTab(tab)}
                  className="vd-card p-4 flex items-center gap-3 text-left transition-colors"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255,79,0,0.4)")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border-dim)")}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: "#FF4F00" }} />
                  <span className="font-mono-tech text-[0.65rem] uppercase tracking-wider text-white">{label}</span>
                </button>
              ))}
            </div>

            {/* Charts row: fee donut + attendance KPIs */}
            {(adminData?.users ?? []).length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="vd-card p-5 flex flex-col gap-3">
                  <div className="vd-eyebrow text-[0.55rem]">Team Fee Overview</div>
                  <div className="flex justify-center">
                    <FeeDonutChart
                      paid={(adminData?.users ?? []).reduce((s, u) => s + u.paidTotal, 0)}
                      remaining={(adminData?.users ?? []).reduce((s, u) => s + u.remaining, 0)}
                      size={160}
                    />
                  </div>
                </div>
                <div className="vd-card p-5 flex flex-col gap-4">
                  <div className="vd-eyebrow text-[0.55rem]">Attendance KPIs</div>
                  <div className="flex items-center justify-around flex-1">
                    <ProgressRing
                      value={roster.length > 0 ? Math.round(roster.filter(r => r.todayPresent).length / roster.length * 100) : 0}
                      label="Today"
                      size={88}
                      color="#FF4F00"
                    />
                    <ProgressRing
                      value={roster.length > 0 ? Math.round(roster.reduce((s, r) => s + r.attendancePct14d, 0) / roster.length) : 0}
                      label="14d Avg"
                      size={88}
                      color="#34d399"
                    />
                    <ProgressRing
                      value={adminData && adminData.users.length > 0 ? Math.round(adminData.users.filter(u => u.remaining === 0).length / adminData.users.length * 100) : 0}
                      label="Fees Clear"
                      size={88}
                      color="#818cf8"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Team attendance timeline */}
            {teamDays14d.length > 0 && (
              <div className="vd-card p-5">
                <div className="vd-eyebrow text-[0.55rem] mb-4">14-Day Team Presence</div>
                <TeamAttendanceChart days={teamDays14d} />
              </div>
            )}

            {/* Member fee summary */}
            <div className="vd-card overflow-hidden">
              <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--border-dim)" }}>
                <div className="vd-eyebrow text-[0.55rem]">Member Fee Summary</div>
              </div>
              <div className="overflow-x-auto">
                <table className="vd-table">
                  <thead>
                    <tr>
                      {["Name", "Reg#", "Division", "Role", "Total Fee", "Paid", "Remaining"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(adminData?.users ?? []).map((u) => (
                      <tr key={u.id}>
                        <td className="font-semibold text-white">{u.name}</td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{u.regNumber}</td>
                        <td style={{ color: "var(--gray-1)" }}>{u.division}</td>
                        <td>
                          <span className={u.accessRole === "ADMIN" ? "vd-badge vd-badge-orange" : "vd-badge vd-badge-gray"}>
                            {u.designation}
                          </span>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{fmtAmount(u.totalFee)}</td>
                        <td className="font-mono-tech text-xs" style={{ color: "#34d399" }}>{fmtAmount(u.paidTotal)}</td>
                        <td className="font-mono-tech text-xs" style={{ color: u.remaining > 0 ? "#FF4F00" : "#34d399" }}>
                          {fmtAmount(u.remaining)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══ ATTENDANCE ══════════════════════════════════════════════════════ */}
        {activeTab === "attendance" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Daily Roster</div>
                <h2 className="vd-heading text-2xl">Attendance</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => changeDate(-1)}
                  className="p-2 transition-colors"
                  style={{ border: "1px solid var(--gray-3)", color: "var(--gray-2)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#FF4F00"; e.currentTarget.style.color = "#FF4F00"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--gray-3)"; e.currentTarget.style.color = "var(--gray-2)"; }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="font-mono-tech text-sm text-white px-4 py-2 min-w-36 text-center"
                  style={{ border: "1px solid var(--gray-3)" }}>
                  {new Date(attendanceDate).toLocaleDateString("en-IN", {
                    weekday: "short", day: "2-digit", month: "short", year: "numeric",
                  })}
                </div>
                <button
                  onClick={() => changeDate(1)}
                  disabled={attendanceDate >= todayIST()}
                  className="p-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{ border: "1px solid var(--gray-3)", color: "var(--gray-2)" }}
                  onMouseEnter={(e) => { if (!e.currentTarget.disabled) { e.currentTarget.style.borderColor = "#FF4F00"; e.currentTarget.style.color = "#FF4F00"; } }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--gray-3)"; e.currentTarget.style.color = "var(--gray-2)"; }}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setAttendanceDate(todayIST()); fetchAttendance(todayIST()); }}
                  className="vd-btn vd-btn-ghost vd-btn-xs"
                >
                  Today
                </button>
              </div>
            </div>

            <div className="vd-card overflow-hidden">
              <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--border-dim)" }}>
                <CalendarDays className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                <span className="font-mono-tech text-[0.6rem] uppercase tracking-wider" style={{ color: "var(--gray-2)" }}>
                  Ranked by rolling 14-day attendance · {roster.length} members · Toggle updates live ranking
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="vd-table">
                  <thead>
                    <tr>
                      {["#", "Member", "Reg#", "Division", "14d %", "14d / 14", "Today", "Toggle"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {roster.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <span className="font-mono-tech text-sm font-bold" style={{ color: "#FF4F00" }}>#{m.rank}</span>
                        </td>
                        <td>
                          <div className="font-semibold text-sm text-white">{m.name}</div>
                          <div className="font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>{m.designation}</div>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{m.regNumber}</td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{m.division}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="vd-progress-track" style={{ width: 56 }}>
                              <div className="vd-progress-fill" style={{ width: `${m.attendancePct14d}%` }} />
                            </div>
                            <span className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{m.attendancePct14d}%</span>
                          </div>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{m.presentDays14d}/14</td>
                        <td>
                          <span className={m.todayPresent ? "vd-badge vd-badge-green" : "vd-badge vd-badge-gray"}>
                            {m.todayPresent ? "PRESENT" : "ABSENT"}
                          </span>
                        </td>
                        <td>
                          <AttendanceSlider
                            present={m.todayPresent}
                            disabled={togglingId === m.id}
                            onToggle={() => handleToggle(m.id, !m.todayPresent)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══ MEMBERS ═════════════════════════════════════════════════════════ */}
        {activeTab === "members" && (
          <div className="space-y-5">
            <div>
              <div className="vd-eyebrow mb-1">Roster</div>
              <h2 className="vd-heading text-2xl">Team Members</h2>
            </div>
            <div className="vd-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="vd-table">
                  <thead>
                    <tr>
                      {["Name", "Reg#", "Email", "Division", "Sub-team", "Role", "Tenure", "Paid / Fee"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(adminData?.users ?? []).map((u) => (
                      <tr key={u.id}>
                        <td className="font-semibold text-white whitespace-nowrap">{u.name}</td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{u.regNumber}</td>
                        <td className="font-mono-tech text-xs max-w-[180px] truncate" style={{ color: "var(--gray-1)" }}>{u.email}</td>
                        <td style={{ color: "var(--gray-1)" }}>{u.division}</td>
                        <td className="text-xs" style={{ color: "var(--gray-2)" }}>{u.subTeam}</td>
                        <td>
                          <span className={u.accessRole === "ADMIN" ? "vd-badge vd-badge-orange" : "vd-badge vd-badge-gray"}>
                            {u.designation}
                          </span>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-2)" }}>{u.tenure}</td>
                        <td>
                          <div className="font-mono-tech text-xs">
                            <span style={{ color: "#34d399" }}>{fmtAmount(u.paidTotal)}</span>
                            <span style={{ color: "var(--gray-3)" }}> / </span>
                            <span style={{ color: "var(--gray-1)" }}>{fmtAmount(u.totalFee)}</span>
                          </div>
                          <div className="vd-progress-track mt-1.5" style={{ width: 56 }}>
                            <div className="vd-progress-fill"
                              style={{ width: `${u.totalFee > 0 ? Math.min(100, (u.paidTotal / u.totalFee) * 100) : 0}%` }} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══ PAYMENTS ════════════════════════════════════════════════════════ */}
        {activeTab === "payments" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Finance</div>
                <h2 className="vd-heading text-2xl">Payment Submissions</h2>
              </div>
              <div className="flex gap-2 flex-wrap">
                {["ALL", "PENDING", "VERIFIED", "REJECTED"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setPayFilter(s)}
                    className="vd-btn vd-btn-xs transition-colors"
                    style={payFilter === s
                      ? { background: "rgba(255,79,0,0.12)", border: "1px solid #FF4F00", color: "#FF4F00" }
                      : { background: "transparent", border: "1px solid var(--gray-3)", color: "var(--gray-2)" }
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="vd-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="vd-table">
                  <thead>
                    <tr>
                      {["Member", "Amount", "UTR #", "Screenshot", "Notes", "Status", "Date", "Actions"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(adminData?.payments ?? [])
                      .filter((p) => payFilter === "ALL" || p.status === payFilter)
                      .map((p) => (
                        <tr key={p.id} style={p.status === "PENDING" ? { background: "rgba(234,179,8,0.03)" } : {}}>
                          <td>
                            <div className="font-semibold text-white whitespace-nowrap">{p.user.name}</div>
                            <div className="font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>
                              {p.user.regNumber} · {p.user.division}
                            </div>
                          </td>
                          <td className="font-display font-black italic whitespace-nowrap" style={{ color: "#FF4F00" }}>
                            {fmtAmount(p.amount)}
                          </td>
                          <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{p.utrNumber}</td>
                          <td>
                            {p.screenshot ? (
                              <button
                                type="button"
                                onClick={() => setPreviewPayment(p)}
                                className="inline-flex items-center gap-1.5 vd-btn vd-btn-xs"
                                style={{ background: "rgba(255,79,0,0.12)", border: "1px solid rgba(255,79,0,0.35)", color: "#FF4F00" }}
                              >
                                <Eye className="w-3 h-3" /> View
                              </button>
                            ) : (
                              <span className="font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>—</span>
                            )}
                          </td>
                          <td className="text-xs max-w-[150px] truncate" style={{ color: "var(--gray-2)" }}>{p.notes || "—"}</td>
                          <td>
                            <span className={STATUS_BADGE[p.status] ?? "vd-badge vd-badge-gray"}>{p.status}</span>
                          </td>
                          <td className="font-mono-tech text-xs whitespace-nowrap" style={{ color: "var(--gray-2)" }}>{fmt(p.createdAt)}</td>
                          <td>
                            {p.status === "PENDING" && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handlePaymentAction(p.id, "VERIFIED")}
                                  className="vd-btn vd-btn-xs whitespace-nowrap"
                                  style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#34d399" }}
                                >
                                  Verify ✓
                                </button>
                                <button
                                  onClick={() => handlePaymentAction(p.id, "REJECTED")}
                                  className="vd-btn vd-btn-xs"
                                  style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}
                                >
                                  Reject ✗
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
            <ScreenshotModal
              src={previewPayment?.screenshot ?? null}
              title={previewPayment ? `${previewPayment.user.name} — ${fmtAmount(previewPayment.amount)}` : undefined}
              subtitle={previewPayment ? `${previewPayment.user.regNumber} · UTR ${previewPayment.utrNumber}` : undefined}
              status={previewPayment?.status}
              onClose={() => setPreviewPayment(null)}
              onVerify={previewPayment ? async () => { await handlePaymentAction(previewPayment.id, "VERIFIED"); setPreviewPayment(null); } : undefined}
              onReject={previewPayment ? async () => { await handlePaymentAction(previewPayment.id, "REJECTED"); setPreviewPayment(null); } : undefined}
            />
          </div>
        )}

        {/* ═══ FEES ════════════════════════════════════════════════════════════ */}
        {activeTab === "fees" && (
          <div className="space-y-5">
            <div>
              <div className="vd-eyebrow mb-1">Configuration</div>
              <h2 className="vd-heading text-2xl">Division Fee Config</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(adminData?.feeConfigs ?? []).map((fc) => (
                <div key={fc.division} className="vd-card p-6 space-y-4">
                  <div>
                    <div className="vd-eyebrow text-[0.55rem] mb-1">{fc.division} Division</div>
                    <div className="font-display font-black italic text-3xl text-white">{fmtAmount(fc.tenureFee)}</div>
                    <div className="text-xs mt-0.5" style={{ color: "var(--gray-2)" }}>per tenure</div>
                  </div>
                  <p className="text-xs" style={{ color: "var(--gray-2)" }}>{fc.description}</p>
                  <div className="font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>UPI: {fc.upiId}</div>

                  {editingFee === fc.division ? (
                    <div className="space-y-2">
                      <input
                        type="number"
                        value={feeEditVal}
                        onChange={(e) => setFeeEditVal(e.target.value)}
                        placeholder="New fee amount (₹)"
                        className="vd-input"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveFee(fc.division)}
                          disabled={feeSaving || !feeEditVal}
                          className="vd-btn vd-btn-primary vd-btn-xs flex-1 justify-center disabled:opacity-60"
                        >
                          {feeSaving ? "Saving…" : "Save"}
                        </button>
                        <button
                          onClick={() => { setEditingFee(null); setFeeEditVal(""); }}
                          className="vd-btn vd-btn-ghost vd-btn-xs px-3"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setEditingFee(fc.division); setFeeEditVal(String(fc.tenureFee)); }}
                      className="vd-btn vd-btn-ghost vd-btn-xs w-full justify-center"
                    >
                      Edit Fee Amount
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ TICKETS ═════════════════════════════════════════════════════════ */}
        {activeTab === "tickets" && (
          <div className="space-y-5">
            <div>
              <div className="vd-eyebrow mb-1">Procurement</div>
              <h2 className="vd-heading text-2xl">Funding Tickets</h2>
            </div>
            <div className="vd-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="vd-table">
                  <thead>
                    <tr>
                      {["Title", "Requested By", "Division", "Amount", "What / Why", "Status", "Actions"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(adminData?.tickets ?? []).map((t) => (
                      <tr key={t.id} style={t.status === "PENDING" ? { background: "rgba(234,179,8,0.03)" } : {}}>
                        <td className="font-semibold text-white max-w-[150px]">{t.title}</td>
                        <td>
                          <div className="font-semibold text-white text-xs whitespace-nowrap">{t.requestedBy.name}</div>
                          <div className="font-mono-tech text-[0.55rem]" style={{ color: "var(--gray-2)" }}>{t.requestedBy.regNumber}</div>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{t.division}</td>
                        <td className="font-display font-black italic whitespace-nowrap" style={{ color: "#FF4F00" }}>
                          {fmtAmount(t.amount)}
                        </td>
                        <td className="text-xs max-w-[200px]">
                          <div className="truncate" style={{ color: "var(--gray-1)" }}>{t.whatNeeded}</div>
                          <div className="truncate" style={{ color: "var(--gray-2)" }}>{t.whyNeeded}</div>
                        </td>
                        <td>
                          <span className={STATUS_BADGE[t.status] ?? "vd-badge vd-badge-gray"}>{t.status}</span>
                        </td>
                        <td>
                          {t.status === "PENDING" && (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleTicketAction(t.id, "APPROVED")}
                                className="vd-btn vd-btn-xs whitespace-nowrap"
                                style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.3)", color: "#60a5fa" }}
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleTicketAction(t.id, "REJECTED")}
                                className="vd-btn vd-btn-xs"
                                style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}
                              >
                                Reject
                              </button>
                            </div>
                          )}
                          {t.status === "APPROVED" && (
                            <button
                              onClick={() => handleTicketAction(t.id, "DISBURSED")}
                              className="vd-btn vd-btn-xs whitespace-nowrap"
                              style={{ background: "rgba(168,85,247,0.12)", border: "1px solid rgba(168,85,247,0.3)", color: "#c084fc" }}
                            >
                              Mark Disbursed
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══ VEHICLES ════════════════════════════════════════════════════════ */}
        {activeTab === "vehicles" && (
          <div className="space-y-5">
            <div>
              <div className="vd-eyebrow mb-1">Workshop</div>
              <h2 className="vd-heading text-2xl">Vehicles &amp; Part Logs</h2>
            </div>
            {(adminData?.vehicles ?? []).map((v) => (
              <div key={v.id} className="vd-card overflow-hidden">
                <div className="p-5 flex items-center justify-between gap-4" style={{ borderBottom: "1px solid var(--border-dim)" }}>
                  <div className="flex items-center gap-3">
                    <Car className="w-5 h-5" style={{ color: "#FF4F00" }} />
                    <div>
                      <div className="font-display font-black italic text-xl text-white">{v.code}</div>
                      <div className="text-sm" style={{ color: "var(--gray-1)" }}>{v.name}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={STATUS_BADGE[v.status] ?? "vd-badge vd-badge-gray"}>{v.status.replace("_", " ")}</span>
                    <span className="font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>{v.season}</span>
                    <button
                      onClick={() => setAddPartVehicleId(addPartVehicleId === v.id ? null : v.id)}
                      className="vd-btn vd-btn-xs flex items-center gap-1.5"
                      style={{ background: "rgba(255,79,0,0.1)", border: "1px solid rgba(255,79,0,0.3)", color: "#FF4F00" }}
                    >
                      <Plus className="w-3 h-3" />
                      Add Part
                    </button>
                  </div>
                </div>

                {addPartVehicleId === v.id && (
                  <div className="p-5 space-y-3" style={{ background: "rgba(0,0,0,0.3)", borderBottom: "1px solid var(--border-dim)" }}>
                    <div className="vd-eyebrow text-[0.55rem]">Log New Part Purchase</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <input value={partName} onChange={(e) => setPartName(e.target.value)} placeholder="Part Name" className="vd-input" />
                      <input value={partCat} onChange={(e) => setPartCat(e.target.value)} placeholder="Category" className="vd-input" />
                      <input type="number" value={partQty} onChange={(e) => setPartQty(e.target.value)} placeholder="Qty" className="vd-input" />
                      <input type="number" value={partCost} onChange={(e) => setPartCost(e.target.value)} placeholder="Cost (₹)" className="vd-input" />
                      <input value={partVendor} onChange={(e) => setPartVendor(e.target.value)} placeholder="Vendor (optional)" className="vd-input" />
                      <div className="flex gap-2">
                        <button
                          onClick={() => addPart(v.id)}
                          disabled={partSaving || !partName || !partCat || !partCost}
                          className="vd-btn vd-btn-primary vd-btn-xs flex-1 justify-center gap-1.5 disabled:opacity-60"
                        >
                          <Wrench className="w-3 h-3" />
                          {partSaving ? "Saving…" : "Add"}
                        </button>
                        <button onClick={() => setAddPartVehicleId(null)} className="vd-btn vd-btn-ghost vd-btn-xs px-3">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="vd-table">
                    <thead>
                      <tr>
                        {["Part Name", "Category", "Qty", "Cost", "Vendor", "Date"].map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {v.parts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center font-mono-tech text-xs uppercase py-6" style={{ color: "var(--gray-2)" }}>
                            No parts logged yet
                          </td>
                        </tr>
                      ) : (
                        v.parts.map((p) => (
                          <tr key={p.id}>
                            <td className="text-white">{p.partName}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{p.category}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{p.quantity}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "#FF4F00" }}>{fmtAmount(p.cost)}</td>
                            <td className="text-xs" style={{ color: "var(--gray-2)" }}>{p.vendor || "—"}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "var(--gray-2)" }}>{fmt(p.purchasedAt)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 flex justify-end font-mono-tech text-xs" style={{ borderTop: "1px solid var(--border-dim)", color: "var(--gray-1)" }}>
                  Total parts cost:&nbsp;
                  <span style={{ color: "#FF4F00" }}>{fmtAmount(v.parts.reduce((s, p) => s + p.cost, 0))}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ═══ APPLICATIONS ════════════════════════════════════════════════════ */}
        {activeTab === "applications" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Recruitment</div>
                <h2 className="vd-heading text-2xl">Applications</h2>
              </div>
              <div className="flex gap-2 flex-wrap">
                {["ALL", "APPLIED", "SHORTLISTED", "SELECTED", "REJECTED"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setAppFilter(s)}
                    className="vd-btn vd-btn-xs"
                    style={appFilter === s
                      ? { background: "rgba(255,79,0,0.12)", border: "1px solid #FF4F00", color: "#FF4F00" }
                      : { background: "transparent", border: "1px solid var(--gray-3)", color: "var(--gray-2)" }
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              {(adminData?.applications ?? [])
                .filter((a) => appFilter === "ALL" || a.status === appFilter)
                .map((a) => (
                  <div key={a.id} className="vd-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white">{a.fullName}</span>
                          <span className="font-mono-tech text-xs" style={{ color: "var(--gray-1)" }}>{a.regNumber}</span>
                          <span className={STATUS_BADGE[a.status] ?? "vd-badge vd-badge-gray"}>{a.status}</span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>
                          <span>{a.email}</span>
                          <span>{a.phone}</span>
                          <span>{a.yearOfStudy}</span>
                          <span style={{ color: "#FF4F00" }}>{a.division} / {a.subTeam}</span>
                        </div>
                        <p className="text-xs mt-2 max-w-xl" style={{ color: "var(--gray-1)" }}>{a.motivation}</p>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        {(["APPLIED", "SHORTLISTED", "SELECTED", "REJECTED"] as const).map((ns) =>
                          ns !== a.status ? (
                            <button
                              key={ns}
                              onClick={() => handleAppStatus(a.id, ns)}
                              className={`${STATUS_BADGE[ns] ?? "vd-badge vd-badge-gray"} vd-btn vd-btn-xs whitespace-nowrap`}
                              style={{ cursor: "pointer" }}
                            >
                              → {ns}
                            </button>
                          ) : null
                        )}
                      </div>
                    </div>
                    <div className="mt-2 font-mono-tech text-[0.6rem]" style={{ color: "var(--gray-2)" }}>{fmt(a.createdAt)}</div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
