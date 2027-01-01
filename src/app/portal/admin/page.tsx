"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileText,
  IndianRupee,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Star,
  Ticket,
  Trash2,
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
  todaySessionType?: string;
  defaultPresent: boolean;
  lastPresentDate: string | null;
  history14d?: Array<{ date: string; present: boolean; overridden: boolean; sessionType?: string }>;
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

type TaskAssignee = { id: string; name: string; regNumber: string; division: string; subTeam: string };
type TaskAssignment = { id: string; assigneeId: string; assignee: TaskAssignee; status: string; completedAt: string | null; createdAt: string };
type Task = { id: string; title: string; description: string | null; attachments: string | null; deadline: string; priority: string; createdAt: string; creator: { name: string; designation: string }; assignments: TaskAssignment[] };

type TabId = "overview" | "attendance" | "members" | "payments" | "fees" | "tickets" | "vehicles" | "applications" | "tasks";

export default function AdminPortal() {
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<{ name: string; designation: string; email: string } | null>(null);
  const [adminData, setAdminData] = useState<AdminData | null>(null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [attendanceDate, setAttendanceDate] = useState(todayIST());
  const [sessionType, setSessionType] = useState<"MEETING" | "WORKSHOP" | "TRACK">("MEETING");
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

  // T14: Edit UPI ID per fee division
  const [editUpiDivision, setEditUpiDivision] = useState<string | null>(null);
  const [upiEditVal, setUpiEditVal] = useState("");
  const [upiSaving, setUpiSaving] = useState(false);

  // T14: Create member
  const [createMemberOpen, setCreateMemberOpen] = useState(false);
  const [cmForm, setCmForm] = useState({ name: "", email: "", regNumber: "", password: "", division: "CV", subTeam: "Powertrain", designation: "Member", accessRole: "MEMBER", tenure: "2025-26", phone: "" });
  const [cmSaving, setCmSaving] = useState(false);
  const [cmError, setCmError] = useState("");

  // T14: Edit member
  const [editMemberId, setEditMemberId] = useState<string | null>(null);
  const [emForm, setEmForm] = useState({ name: "", division: "CV", subTeam: "Powertrain", designation: "Member", accessRole: "MEMBER", contractStatus: "ACTIVE", tenure: "2025-26", phone: "" });
  const [emSaving, setEmSaving] = useState(false);

  // T15: Create vehicle
  const [createVehicleOpen, setCreateVehicleOpen] = useState(false);
  const [cvForm, setCvForm] = useState({ code: "", name: "", division: "CV", season: "2025-26", status: "IN_BUILD" });
  const [cvSaving, setCvSaving] = useState(false);
  const [cvError, setCvError] = useState("");

  // T15: Link disbursed ticket to vehicle part
  const [linkTicketId, setLinkTicketId] = useState<string | null>(null);
  const [lpForm, setLpForm] = useState({ vehicleId: "", partName: "", category: "", quantity: "1", cost: "", vendor: "" });
  const [lpSaving, setLpSaving] = useState(false);

  // Raise ticket (admin)
  const [showRaiseTicket, setShowRaiseTicket] = useState(false);
  const [rtForm, setRtForm] = useState({ title: "", whatNeeded: "", whyNeeded: "", division: "CV", amount: "" });
  const [rtSaving, setRtSaving] = useState(false);
  const [rtError, setRtError] = useState("");
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(null);

  // T22: Tasks
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskFilter, setTaskFilter] = useState<"ALL" | "PENDING" | "OVERDUE" | "DONE">("ALL");
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", deadline: "", priority: "NORMAL", attachmentUrl: "", attachmentLabel: "" });
  const [taskAssignees, setTaskAssignees] = useState<string[]>([]);
  const [taskSaving, setTaskSaving] = useState(false);
  const [taskError, setTaskError] = useState("");

  // T22: Stars
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [memberFilter, setMemberFilter] = useState<"ALL" | "STARRED">("ALL");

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

  const fetchTasks = useCallback(async () => {
    const res = await fetch("/api/tasks", { cache: "no-store" });
    if (res.ok) { const j = await res.json(); setTasks(j.tasks ?? []); }
  }, []);

  const fetchStars = useCallback(async () => {
    const res = await fetch("/api/stars", { cache: "no-store" });
    if (res.ok) { const j = await res.json(); setStarredIds(j.starredIds ?? []); }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (!meRes.ok) { router.push("/login"); return; }
        const { user, authenticated } = await meRes.json();
        if (!authenticated || user?.accessRole !== "ADMIN") { router.push("/portal/member"); return; }
        setSessionUser(user);
        await Promise.all([fetchAdminData(), fetchAttendance(attendanceDate), fetchTasks(), fetchStars()]);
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
        body: JSON.stringify({ userId, date: attendanceDate, present, sessionType }),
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

  // T14 handlers
  const handleSaveUpi = async (division: string) => {
    setUpiSaving(true);
    const currentFee = adminData!.feeConfigs.find(f => f.division === division)!.tenureFee;
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateFee", division, tenureFee: currentFee, upiId: upiEditVal.trim() }),
    });
    if (res.ok) { await fetchAdminData(); setEditUpiDivision(null); setUpiEditVal(""); }
    setUpiSaving(false);
  };

  const handleCreateMember = async () => {
    setCmSaving(true); setCmError("");
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "createMember", ...cmForm }),
    });
    const data = await res.json();
    if (res.ok) {
      await fetchAdminData();
      setCreateMemberOpen(false);
      setCmForm({ name: "", email: "", regNumber: "", password: "", division: "CV", subTeam: "Powertrain", designation: "Member", accessRole: "MEMBER", tenure: "2025-26", phone: "" });
    } else {
      setCmError(data.error ?? "Failed to create member");
    }
    setCmSaving(false);
  };

  const startEditMember = (u: UserSummary) => {
    setEditMemberId(u.id);
    setEmForm({ name: u.name, division: u.division, subTeam: u.subTeam, designation: u.designation, accessRole: u.accessRole, contractStatus: u.contractStatus, tenure: u.tenure, phone: u.phone ?? "" });
  };

  const handleUpdateMember = async () => {
    if (!editMemberId) return;
    setEmSaving(true);
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updateMember", userId: editMemberId, ...emForm }),
    });
    if (res.ok) { await fetchAdminData(); setEditMemberId(null); }
    setEmSaving(false);
  };

  // T15 handlers
  const handleCreateVehicle = async () => {
    setCvSaving(true); setCvError("");
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "createVehicle", ...cvForm }),
    });
    const data = await res.json();
    if (res.ok) {
      await fetchAdminData();
      setCreateVehicleOpen(false);
      setCvForm({ code: "", name: "", division: "CV", season: "2025-26", status: "IN_BUILD" });
    } else {
      setCvError(data.error ?? "Failed to create vehicle");
    }
    setCvSaving(false);
  };

  const handleRaiseTicket = async () => {
    if (!rtForm.title.trim() || !rtForm.whatNeeded.trim() || !rtForm.whyNeeded.trim() || !Number(rtForm.amount)) {
      setRtError("All fields are required."); return;
    }
    setRtSaving(true); setRtError("");
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: rtForm.title.trim(), whatNeeded: rtForm.whatNeeded.trim(), whyNeeded: rtForm.whyNeeded.trim(), division: rtForm.division, amount: Number(rtForm.amount) }),
    });
    if (res.ok) {
      await fetchAdminData();
      setShowRaiseTicket(false);
      setRtForm({ title: "", whatNeeded: "", whyNeeded: "", division: "CV", amount: "" });
    } else {
      const j = await res.json();
      setRtError(j.error || "Failed to raise ticket");
    }
    setRtSaving(false);
  };

  const handleLinkTicketToPart = async () => {
    if (!linkTicketId) return;
    setLpSaving(true);
    const res = await fetch("/api/admin/manage", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addVehiclePart",
        vehicleId: lpForm.vehicleId,
        partName: lpForm.partName,
        category: lpForm.category,
        quantity: Number(lpForm.quantity),
        cost: Number(lpForm.cost),
        vendor: lpForm.vendor || null,
        ticketId: linkTicketId,
      }),
    });
    if (res.ok) { await fetchAdminData(); setLinkTicketId(null); setLpForm({ vehicleId: "", partName: "", category: "", quantity: "1", cost: "", vendor: "" }); }
    setLpSaving(false);
  };

  const handleCreateTask = async () => {
    if (!taskForm.title.trim() || !taskForm.deadline || !taskAssignees.length) {
      setTaskError("Title, deadline and at least one assignee are required."); return;
    }
    setTaskSaving(true); setTaskError("");
    const attachments = taskForm.attachmentUrl.trim()
      ? [{ type: "url", name: taskForm.attachmentLabel || "Attachment", url: taskForm.attachmentUrl.trim() }]
      : [];
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: taskForm.title.trim(), description: taskForm.description.trim() || null, deadline: taskForm.deadline, priority: taskForm.priority, assigneeIds: taskAssignees, attachments }),
    });
    if (res.ok) {
      await fetchTasks();
      setShowCreateTask(false);
      setTaskForm({ title: "", description: "", deadline: "", priority: "NORMAL", attachmentUrl: "", attachmentLabel: "" });
      setTaskAssignees([]);
    } else {
      const j = await res.json();
      setTaskError(j.error || "Failed to create task");
    }
    setTaskSaving(false);
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Delete this task and all assignments?")) return;
    await fetch("/api/tasks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taskId }) });
    await fetchTasks();
  };

  const toggleStar = async (memberId: string) => {
    const res = await fetch("/api/stars", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memberId }) });
    if (res.ok) {
      const j = await res.json();
      setStarredIds(prev => j.starred ? [...prev, memberId] : prev.filter(id => id !== memberId));
    }
  };

  const TABS: { id: TabId; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: "overview",      label: "Overview",      icon: Shield },
    { id: "attendance",    label: "Attendance",    icon: CalendarDays },
    { id: "members",       label: "Members",       icon: Users },
    { id: "payments",      label: "Payments",      icon: IndianRupee,  badge: adminData?.stats.pendingPayments },
    { id: "fees",          label: "Fees",          icon: BadgeCheck },
    { id: "tickets",       label: "Tickets",       icon: Ticket,       badge: adminData?.stats.pendingTickets },
    { id: "vehicles",      label: "Vehicles",      icon: Car },
    { id: "tasks",         label: "Tasks",         icon: ClipboardList, badge: tasks.filter(t => { const now = new Date(); return t.assignments.some(a => a.status === "PENDING") && new Date(t.deadline) < now; }).length || undefined },
    { id: "applications",  label: "Applications",  icon: FileText,     badge: adminData?.stats.newApplications },
  ];

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--bg)", color: "var(--ink)" }}
      >
        <div className="text-center space-y-3">
          <div className="vd-spinner mx-auto" style={{ width: 32, height: 32, borderWidth: 2 }} />
          <p className="font-mono-tech text-xs uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
            Loading admin portal…
          </p>
        </div>
      </div>
    );
  }

  const stats = adminData?.stats;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >

      {/* ─── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="vd-portal-header px-4 sm:px-6">
        <div className="h-[2px]" style={{ background: "linear-gradient(90deg,#FF4F00,rgba(255,79,0,0.3) 70%,transparent)" }} />
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3">
            <div className="relative w-7 h-7 shrink-0">
              <Image src="/newlogo.png" alt="VD" fill className="object-contain" />
            </div>
            <div>
              <div className="vd-eyebrow text-[0.55rem]">Admin Portal</div>
              <div className="font-display font-black text-sm uppercase leading-tight" style={{ color: "var(--ink)" }}>
                {sessionUser?.name}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block font-mono-tech text-[0.6rem] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>
              {sessionUser?.designation}
            </div>
            <button
              onClick={fetchAdminData}
              title="Refresh data"
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              style={{ color: "var(--ink-muted)", border: "1px solid var(--line)", background: "var(--surface)" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "var(--orange)"; e.currentTarget.style.borderColor = "var(--orange-mid)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "var(--ink-muted)"; e.currentTarget.style.borderColor = "var(--line)"; }}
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
              <span className="ml-0.5 font-mono-tech text-[0.55rem] font-black px-1.5 py-0.5 rounded-sm"
                style={{ background: "#FF4F00", color: "#fff" }}>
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
          <div className="space-y-4">
            {/* Header + mark attendance CTA */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="vd-eyebrow mb-0.5">Command Center</div>
                <h2 className="vd-heading text-xl">Dashboard Overview</h2>
              </div>
              <button
                onClick={() => setActiveTab("attendance")}
                className="vd-btn vd-btn-xs flex items-center gap-2 px-4 py-2 shrink-0 font-mono-tech text-[0.6rem] uppercase tracking-widest cursor-pointer"
                style={{ border: "1px solid var(--orange-mid)", color: "#FF4F00", borderRadius: 8, background: "var(--orange-soft)" }}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Mark Attendance
              </button>
            </div>

            {/* Merged stat + action cards — hover reveals the action */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {([
                {
                  label: "Members", value: stats.totalMembers, icon: Users,
                  tab: "members" as TabId,
                  hover: "View All Members",
                  accent: false,
                },
                {
                  label: "Pending Fees", value: fmtAmount(stats.totalPendingFees), icon: IndianRupee,
                  tab: "fees" as TabId,
                  hover: "Review Collections",
                  accent: true,
                },
                {
                  label: "Pay Queue", value: stats.pendingPayments, icon: AlertCircle,
                  tab: "payments" as TabId,
                  hover: stats.pendingPayments > 0 ? `Verify ${stats.pendingPayments} Pending` : "Payments Clear",
                  accent: false,
                },
                {
                  label: "Open Tickets", value: stats.pendingTickets, icon: Ticket,
                  tab: "tickets" as TabId,
                  hover: stats.pendingTickets > 0 ? `Manage ${stats.pendingTickets} Open` : "No Open Tickets",
                  accent: false,
                },
                {
                  label: "Applications", value: stats.newApplications, icon: FileText,
                  tab: "applications" as TabId,
                  hover: stats.newApplications > 0 ? `Review ${stats.newApplications} New` : "Review Queue",
                  accent: false,
                },
                {
                  label: "Vehicles", value: stats.totalVehicles, icon: Car,
                  tab: "vehicles" as TabId,
                  hover: "Manage Fleet",
                  accent: false,
                },
              ] as const).map(({ label, value, icon: Icon, tab, hover, accent }) => (
                <button
                  key={label}
                  onClick={() => setActiveTab(tab)}
                  className="group relative overflow-hidden text-left"
                  style={{
                    background: accent ? "linear-gradient(135deg, rgba(255,79,0,0.09) 0%, #ffffff 68%)" : "var(--surface)",
                    border: `1px solid ${accent ? "var(--orange-mid)" : "var(--line)"}`,
                    borderRadius: 12,
                    padding: "14px 14px 12px",
                    boxShadow: "var(--shadow-sm)",
                    cursor: "pointer",
                    transition: "border-color 0.15s, box-shadow 0.15s, transform 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--orange)";
                    e.currentTarget.style.boxShadow = "var(--shadow-md)";
                    e.currentTarget.style.transform = "translateY(-1px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = accent ? "var(--orange-mid)" : "var(--line)";
                    e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                    e.currentTarget.style.transform = "";
                  }}
                >
                  {/* Default state — slides up + fades out on hover */}
                  <div className="flex flex-col gap-1.5 transition-all duration-150 group-hover:opacity-0 group-hover:-translate-y-2">
                    <Icon className="w-3.5 h-3.5" style={{ color: accent ? "#FF4F00" : "var(--ink-muted)" }} />
                    <div className="font-display font-black text-lg leading-none" style={{ color: accent ? "#FF4F00" : "var(--ink)" }}>{value}</div>
                    <div className="font-mono-tech text-[0.55rem] uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>{label}</div>
                  </div>
                  {/* Hover state — slides up into view */}
                  <div className="absolute inset-0 flex items-center justify-between px-3.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150">
                    <span className="font-mono-tech text-[0.57rem] font-semibold uppercase tracking-wider leading-tight" style={{ color: "var(--ink)" }}>{hover}</span>
                    <ChevronRight className="w-3 h-3 shrink-0" style={{ color: "#FF4F00" }} />
                  </div>
                </button>
              ))}
            </div>

            {/* Charts — fee donut, KPI rings, 14-day timeline in one compact row */}
            {(adminData?.users ?? []).length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
                {/* Fee donut */}
                <div className="vd-card p-5 flex flex-col gap-3 lg:col-span-2">
                  <div className="vd-eyebrow text-[0.55rem]">Team Fees</div>
                  <div className="flex items-center justify-center flex-1">
                    <FeeDonutChart
                      paid={(adminData?.users ?? []).reduce((s, u) => s + u.paidTotal, 0)}
                      remaining={(adminData?.users ?? []).reduce((s, u) => s + u.remaining, 0)}
                      size={140}
                    />
                  </div>
                </div>
                {/* KPI rings */}
                <div className="vd-card p-5 flex flex-col gap-3 lg:col-span-1">
                  <div className="vd-eyebrow text-[0.55rem]">Attendance</div>
                  <div className="flex items-center justify-around flex-1 gap-1">
                    <ProgressRing value={roster.length > 0 ? Math.round(roster.filter(r => r.todayPresent).length / roster.length * 100) : 0} label="Today" size={72} color="#FF4F00" />
                    <ProgressRing value={roster.length > 0 ? Math.round(roster.reduce((s, r) => s + r.attendancePct14d, 0) / roster.length) : 0} label="14d" size={72} color="#10b981" />
                    <ProgressRing value={adminData && adminData.users.length > 0 ? Math.round(adminData.users.filter(u => u.remaining === 0).length / adminData.users.length * 100) : 0} label="Paid" size={72} color="#4f46e5" />
                  </div>
                </div>
                {/* 14-day timeline */}
                {teamDays14d.length > 0 && (
                  <div className="vd-card p-5 flex flex-col gap-3 lg:col-span-2">
                    <div className="vd-eyebrow text-[0.55rem]">14-Day Presence</div>
                    <div className="flex-1 flex items-center">
                      <TeamAttendanceChart days={teamDays14d} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Member fee summary */}
            <div className="vd-card overflow-hidden">
              <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--line)" }}>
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
                        <td className="font-semibold" style={{ color: "var(--ink)" }}>{u.name}</td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{u.regNumber}</td>
                        <td style={{ color: "var(--ink-soft)" }}>{u.division}</td>
                        <td>
                          <span className={u.accessRole === "ADMIN" ? "vd-badge vd-badge-orange" : "vd-badge vd-badge-gray"}>
                            {u.designation}
                          </span>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{fmtAmount(u.totalFee)}</td>
                        <td className="font-mono-tech text-xs font-semibold" style={{ color: "#0f766e" }}>{fmtAmount(u.paidTotal)}</td>
                        <td className="font-mono-tech text-xs font-semibold" style={{ color: u.remaining > 0 ? "#FF4F00" : "#0f766e" }}>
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
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => changeDate(-1)}
                  className="p-2 rounded-lg transition-colors cursor-pointer"
                  style={{ border: "1px solid var(--line-strong)", color: "var(--ink-muted)", background: "var(--surface)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#FF4F00"; e.currentTarget.style.color = "#FF4F00"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--line-strong)"; e.currentTarget.style.color = "var(--ink-muted)"; }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="font-mono-tech text-sm px-4 py-2 min-w-36 text-center rounded-lg"
                  style={{ border: "1px solid var(--line-strong)", color: "var(--ink)", background: "var(--surface)" }}>
                  {new Date(attendanceDate).toLocaleDateString("en-IN", {
                    weekday: "short", day: "2-digit", month: "short", year: "numeric",
                  })}
                </div>
                <button
                  onClick={() => changeDate(1)}
                  disabled={attendanceDate >= todayIST()}
                  className="p-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  style={{ border: "1px solid var(--line-strong)", color: "var(--ink-muted)", background: "var(--surface)" }}
                  onMouseEnter={(e) => { if (!e.currentTarget.disabled) { e.currentTarget.style.borderColor = "#FF4F00"; e.currentTarget.style.color = "#FF4F00"; } }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--line-strong)"; e.currentTarget.style.color = "var(--ink-muted)"; }}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setAttendanceDate(todayIST()); fetchAttendance(todayIST()); }}
                  className="vd-btn vd-btn-ghost vd-btn-xs"
                >
                  Today
                </button>
                <div className="flex items-center ml-2 rounded-lg overflow-hidden" style={{ border: "1px solid var(--line-strong)", background: "var(--surface)" }} role="group" aria-label="Session Type">
                  {(["MEETING", "WORKSHOP", "TRACK"] as const).map((st) => {
                    const active = sessionType === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSessionType(st)}
                        className="font-mono-tech text-[0.65rem] uppercase tracking-wider px-2.5 py-1.5 transition-colors cursor-pointer"
                        style={{
                          background: active ? "#FF4F00" : "transparent",
                          color: active ? "#FFFFFF" : "var(--ink-muted)",
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="vd-card overflow-hidden">
              <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--line)" }}>
                <CalendarDays className="w-3.5 h-3.5" style={{ color: "#FF4F00" }} />
                <span className="font-mono-tech text-[0.6rem] uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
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
                          <div className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{m.name}</div>
                          <div className="font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>{m.designation}</div>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{m.regNumber}</td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{m.division}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="vd-progress-track" style={{ width: 56 }}>
                              <div className="vd-progress-fill" style={{ width: `${m.attendancePct14d}%` }} />
                            </div>
                            <span className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{m.attendancePct14d}%</span>
                          </div>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{m.presentDays14d}/14</td>
                        <td>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={m.todayPresent ? "vd-badge vd-badge-green" : "vd-badge vd-badge-gray"}>
                              {m.todayPresent ? "PRESENT" : "ABSENT"}
                            </span>
                            {m.todayOverridden && m.todaySessionType && (
                              <span
                                className="font-mono-tech text-[0.55rem] uppercase tracking-wider px-1.5 py-0.5 rounded-sm"
                                style={{
                                  border: "1px solid var(--orange-mid)",
                                  color: "#FF4F00",
                                  background: "var(--orange-soft)",
                                }}
                              >
                                {m.todaySessionType}
                              </span>
                            )}
                          </div>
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
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Roster</div>
                <h2 className="vd-heading text-2xl">Team Members</h2>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex" style={{ border: "1px solid var(--line-strong)", borderRadius: 8, overflow: "hidden", background: "var(--surface)" }}>
                  {(["ALL", "STARRED"] as const).map(f => (
                    <button key={f} onClick={() => setMemberFilter(f)}
                      className="px-3 py-1.5 font-mono-tech text-[0.55rem] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                      style={{ background: memberFilter === f ? "#FF4F00" : "transparent", color: memberFilter === f ? "#fff" : "var(--ink-muted)" }}>
                      {f === "STARRED" ? `⭐ Starred (${starredIds.length})` : "All"}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => { setActiveTab("tasks"); setShowCreateTask(true); setTaskForm({ title: "", description: "", deadline: "", priority: "NORMAL", attachmentUrl: "", attachmentLabel: "" }); setTaskAssignees(memberFilter === "STARRED" ? starredIds : []); setTaskError(""); }}
                  className="vd-btn vd-btn-sm flex items-center gap-2"
                  style={{ border: "1px solid var(--orange-mid)", color: "#FF4F00", background: "var(--orange-soft)" }}>
                  <ClipboardList className="w-3.5 h-3.5" />
                  {memberFilter === "STARRED" ? "Assign to Starred" : "Assign Task"}
                </button>
                <button onClick={() => { setCreateMemberOpen(!createMemberOpen); setCmError(""); }} className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5" />{createMemberOpen ? "Cancel" : "Add Member"}
                </button>
              </div>
            </div>

            {/* Create Member Form */}
            {createMemberOpen && (
              <div className="vd-card p-5 space-y-4">
                <div className="vd-eyebrow text-[0.55rem]">New Team Member</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input value={cmForm.name} onChange={e => setCmForm(f => ({ ...f, name: e.target.value }))} placeholder="Full Name *" className="vd-input" />
                  <input value={cmForm.email} onChange={e => setCmForm(f => ({ ...f, email: e.target.value }))} placeholder="Email *" className="vd-input" type="email" />
                  <input value={cmForm.regNumber} onChange={e => setCmForm(f => ({ ...f, regNumber: e.target.value }))} placeholder="Reg Number * (e.g. 24BME10214)" className="vd-input" />
                  <input value={cmForm.password} onChange={e => setCmForm(f => ({ ...f, password: e.target.value }))} placeholder="Temp Password *" className="vd-input" type="password" />
                  <input value={cmForm.phone} onChange={e => setCmForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone (optional)" className="vd-input" />
                  <input value={cmForm.designation} onChange={e => setCmForm(f => ({ ...f, designation: e.target.value }))} placeholder="Designation (e.g. Member)" className="vd-input" />
                  <select value={cmForm.division} onChange={e => setCmForm(f => ({ ...f, division: e.target.value }))} className="vd-select">
                    <option value="CV">Combustion Vehicle (CV)</option>
                    <option value="EV">Electric Vehicle (EV)</option>
                    <option value="Corporate">Corporate</option>
                  </select>
                  <select value={cmForm.subTeam} onChange={e => setCmForm(f => ({ ...f, subTeam: e.target.value }))} className="vd-select">
                    {["Corporate","CAD & CAE","Powertrain","Vehicle Dynamics","Manufacturing","Brakes"].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select value={cmForm.accessRole} onChange={e => setCmForm(f => ({ ...f, accessRole: e.target.value }))} className="vd-select">
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                  <input value={cmForm.tenure} onChange={e => setCmForm(f => ({ ...f, tenure: e.target.value }))} placeholder="Tenure (e.g. 2025-26)" className="vd-input" />
                </div>
                {cmError && <p className="font-mono-tech text-[0.65rem]" style={{ color: "#b91c1c" }}>{cmError}</p>}
                <button
                  onClick={handleCreateMember}
                  disabled={cmSaving || !cmForm.name || !cmForm.email || !cmForm.regNumber || !cmForm.password}
                  className="vd-btn vd-btn-primary vd-btn-sm disabled:opacity-60"
                >
                  {cmSaving ? "Creating…" : "Create & Whitelist"}
                </button>
              </div>
            )}

            <div className="vd-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="vd-table">
                  <thead>
                    <tr>
                      {["★", "Name", "Reg#", "Email", "Division", "Role", "Contract", "Paid / Fee", "Active", "Actions"].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(adminData?.users ?? []).filter(u => memberFilter === "ALL" || starredIds.includes(u.id)).map((u) => (
                      <Fragment key={u.id}>
                        <tr style={!u.isWhitelisted ? { opacity: 0.55 } : {}}>
                          <td>
                            <button
                              onClick={() => toggleStar(u.id)}
                              title={starredIds.includes(u.id) ? "Unstar member" : "Star member"}
                              className="p-1 transition-all cursor-pointer"
                              style={{ color: starredIds.includes(u.id) ? "#FF4F00" : "var(--ink-mute-2)" }}>
                              <Star className="w-3.5 h-3.5" fill={starredIds.includes(u.id) ? "currentColor" : "none"} />
                            </button>
                          </td>
                          <td className="font-semibold whitespace-nowrap" style={{ color: "var(--ink)" }}>{u.name}</td>
                          <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{u.regNumber}</td>
                          <td className="font-mono-tech text-xs max-w-[160px] truncate" style={{ color: "var(--ink-muted)" }}>{u.email}</td>
                          <td className="text-xs" style={{ color: "var(--ink-soft)" }}>{u.division}<br /><span style={{ color: "var(--ink-muted)", fontSize: "0.62rem" }}>{u.subTeam}</span></td>
                          <td>
                            <span className={u.accessRole === "ADMIN" ? "vd-badge vd-badge-orange" : "vd-badge vd-badge-gray"}>
                              {u.designation}
                            </span>
                          </td>
                          <td>
                            <span className={u.contractStatus === "ACTIVE" ? "vd-badge vd-badge-green" : "vd-badge vd-badge-red"}>
                              {u.contractStatus}
                            </span>
                          </td>
                          <td>
                            <div className="font-mono-tech text-xs">
                              <span style={{ color: "#0f766e" }}>{fmtAmount(u.paidTotal)}</span>
                              <span style={{ color: "var(--ink-mute-2)" }}> / </span>
                              <span style={{ color: "var(--ink-soft)" }}>{fmtAmount(u.totalFee)}</span>
                            </div>
                            <div className="vd-progress-track mt-1.5" style={{ width: 56 }}>
                              <div className="vd-progress-fill" style={{ width: `${u.totalFee > 0 ? Math.min(100, (u.paidTotal / u.totalFee) * 100) : 0}%` }} />
                            </div>
                          </td>
                          <td>
                            <button
                              onClick={() => { fetch("/api/admin/manage", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "toggleWhitelist", userId: u.id, isWhitelisted: !u.isWhitelisted }) }).then(r => { if (r.ok) fetchAdminData(); }); }}
                              className={`vd-toggle h-6 w-11 ${u.isWhitelisted ? "" : "opacity-60"}`}
                              data-on={String(u.isWhitelisted)}
                            >
                              <div className="vd-toggle-track" />
                            </button>
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => editMemberId === u.id ? setEditMemberId(null) : startEditMember(u)}
                                className="vd-btn vd-btn-xs"
                                style={{ background: "var(--orange-soft)", border: "1px solid var(--orange-mid)", color: "#FF4F00" }}
                              >
                                {editMemberId === u.id ? "Cancel" : "Edit"}
                              </button>
                              <button
                                onClick={() => { setActiveTab("tasks"); setShowCreateTask(true); setTaskForm({ title: "", description: "", deadline: "", priority: "NORMAL", attachmentUrl: "", attachmentLabel: "" }); setTaskAssignees([u.id]); setTaskError(""); }}
                                className="vd-btn vd-btn-xs flex items-center gap-1"
                                style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.3)", color: "#1d4ed8" }}
                                title={`Assign task to ${u.name}`}
                              >
                                <ClipboardList className="w-3 h-3" />
                                Assign
                              </button>
                            </div>
                          </td>
                        </tr>
                        {editMemberId === u.id && (
                          <tr key={`edit-${u.id}`} style={{ background: "var(--bg-tint)" }}>
                            <td colSpan={10} className="p-4">
                              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                <input value={emForm.name} onChange={e => setEmForm(f => ({ ...f, name: e.target.value }))} placeholder="Name" className="vd-input" />
                                <input value={emForm.designation} onChange={e => setEmForm(f => ({ ...f, designation: e.target.value }))} placeholder="Designation" className="vd-input" />
                                <select value={emForm.division} onChange={e => setEmForm(f => ({ ...f, division: e.target.value }))} className="vd-select">
                                  <option value="CV">CV</option>
                                  <option value="EV">EV</option>
                                  <option value="Corporate">Corporate</option>
                                </select>
                                <select value={emForm.subTeam} onChange={e => setEmForm(f => ({ ...f, subTeam: e.target.value }))} className="vd-select">
                                  {["Corporate","CAD & CAE","Powertrain","Vehicle Dynamics","Manufacturing","Brakes"].map(s => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                                <select value={emForm.accessRole} onChange={e => setEmForm(f => ({ ...f, accessRole: e.target.value }))} className="vd-select">
                                  <option value="MEMBER">Member</option>
                                  <option value="ADMIN">Admin</option>
                                </select>
                                <select value={emForm.contractStatus} onChange={e => setEmForm(f => ({ ...f, contractStatus: e.target.value }))} className="vd-select">
                                  <option value="ACTIVE">Active</option>
                                  <option value="INACTIVE">Inactive</option>
                                  <option value="ALUMNI">Alumni</option>
                                </select>
                                <input value={emForm.tenure} onChange={e => setEmForm(f => ({ ...f, tenure: e.target.value }))} placeholder="Tenure" className="vd-input" />
                                <input value={emForm.phone} onChange={e => setEmForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone" className="vd-input" />
                              </div>
                              <button
                                onClick={handleUpdateMember}
                                disabled={emSaving}
                                className="vd-btn vd-btn-primary vd-btn-xs mt-3 disabled:opacity-60"
                              >
                                {emSaving ? "Saving…" : "Save Changes"}
                              </button>
                            </td>
                          </tr>
                        )}
                      </Fragment>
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
                      ? { background: "var(--orange-soft)", border: "1px solid #FF4F00", color: "#FF4F00" }
                      : { background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--ink-muted)" }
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
                        <tr key={p.id} style={p.status === "PENDING" ? { background: "rgba(234,179,8,0.06)" } : {}}>
                          <td>
                            <div className="font-semibold whitespace-nowrap" style={{ color: "var(--ink)" }}>{p.user.name}</div>
                            <div className="font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>
                              {p.user.regNumber} · {p.user.division}
                            </div>
                          </td>
                          <td className="font-display font-black italic whitespace-nowrap" style={{ color: "#FF4F00" }}>
                            {fmtAmount(p.amount)}
                          </td>
                          <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{p.utrNumber}</td>
                          <td>
                            {p.screenshot ? (
                              <button
                                type="button"
                                onClick={() => setPreviewPayment(p)}
                                className="inline-flex items-center gap-1.5 vd-btn vd-btn-xs"
                                style={{ background: "var(--orange-soft)", border: "1px solid var(--orange-mid)", color: "#FF4F00" }}
                              >
                                <Eye className="w-3 h-3" /> View
                              </button>
                            ) : (
                              <span className="font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>—</span>
                            )}
                          </td>
                          <td className="text-xs max-w-[150px] truncate" style={{ color: "var(--ink-muted)" }}>{p.notes || "—"}</td>
                          <td>
                            <span className={STATUS_BADGE[p.status] ?? "vd-badge vd-badge-gray"}>{p.status}</span>
                          </td>
                          <td className="font-mono-tech text-xs whitespace-nowrap" style={{ color: "var(--ink-muted)" }}>{fmt(p.createdAt)}</td>
                          <td>
                            {p.status === "PENDING" && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handlePaymentAction(p.id, "VERIFIED")}
                                  className="vd-btn vd-btn-xs whitespace-nowrap"
                                  style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)", color: "#0f766e" }}
                                >
                                  Verify ✓
                                </button>
                                <button
                                  onClick={() => handlePaymentAction(p.id, "REJECTED")}
                                  className="vd-btn vd-btn-xs"
                                  style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#b91c1c" }}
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
                    <div className="font-display font-black italic text-3xl" style={{ color: "var(--ink)" }}>{fmtAmount(fc.tenureFee)}</div>
                    <div className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>per tenure</div>
                  </div>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>{fc.description}</p>
                  {editUpiDivision === fc.division ? (
                    <div className="space-y-2">
                      <input
                        value={upiEditVal}
                        onChange={e => setUpiEditVal(e.target.value)}
                        placeholder="UPI ID (e.g. vayudrifters@sbi)"
                        className="vd-input font-mono-tech text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveUpi(fc.division)}
                          disabled={upiSaving || !upiEditVal.trim()}
                          className="vd-btn vd-btn-primary vd-btn-xs flex-1 justify-center disabled:opacity-60"
                        >
                          {upiSaving ? "Saving…" : "Save UPI"}
                        </button>
                        <button onClick={() => { setEditUpiDivision(null); setUpiEditVal(""); }} className="vd-btn vd-btn-ghost vd-btn-xs px-3">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>UPI: {fc.upiId}</span>
                      <button
                        onClick={() => { setEditUpiDivision(fc.division); setUpiEditVal(fc.upiId); }}
                        className="vd-btn vd-btn-ghost vd-btn-xs"
                        style={{ fontSize: "0.55rem" }}
                      >
                        Edit
                      </button>
                    </div>
                  )}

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
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Procurement</div>
                <h2 className="vd-heading text-2xl">Funding Tickets</h2>
              </div>
              <button
                onClick={() => { setShowRaiseTicket(v => !v); setRtError(""); }}
                className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" />{showRaiseTicket ? "Cancel" : "New Ticket"}
              </button>
            </div>

            {showRaiseTicket && (
              <div className="vd-card p-5 space-y-4">
                <div className="vd-eyebrow text-[0.55rem]">Raise Funding Ticket</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={rtForm.title} onChange={e => setRtForm(f => ({ ...f, title: e.target.value }))} placeholder="Title *" className="vd-input sm:col-span-2" />
                  <textarea value={rtForm.whatNeeded} onChange={e => setRtForm(f => ({ ...f, whatNeeded: e.target.value }))} placeholder="What is needed? *" rows={2} className="vd-input resize-none" />
                  <textarea value={rtForm.whyNeeded} onChange={e => setRtForm(f => ({ ...f, whyNeeded: e.target.value }))} placeholder="Why is it needed? *" rows={2} className="vd-input resize-none" />
                  <select value={rtForm.division} onChange={e => setRtForm(f => ({ ...f, division: e.target.value }))} className="vd-select">
                    <option value="CV">Combustion Vehicle (CV)</option>
                    <option value="EV">Electric Vehicle (EV)</option>
                    <option value="Corporate">Corporate</option>
                  </select>
                  <input type="number" value={rtForm.amount} onChange={e => setRtForm(f => ({ ...f, amount: e.target.value }))} placeholder="Amount (₹) *" className="vd-input" />
                </div>
                {rtError && <p className="font-mono-tech text-[0.65rem]" style={{ color: "#b91c1c" }}>{rtError}</p>}
                <button
                  onClick={handleRaiseTicket}
                  disabled={rtSaving}
                  className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2 disabled:opacity-60"
                >
                  {rtSaving ? <><div className="vd-spinner vd-spinner-sm" /> Raising…</> : <><Send className="w-3.5 h-3.5" /> Raise Ticket</>}
                </button>
              </div>
            )}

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
                      <Fragment key={t.id}>
                      <tr
                        style={t.status === "PENDING" ? { background: "rgba(234,179,8,0.06)" } : {}}
                      >
                        <td>
                          <button
                            onClick={() => setExpandedTicketId(expandedTicketId === t.id ? null : t.id)}
                            className="text-left font-semibold hover:text-[#FF4F00] transition-colors cursor-pointer"
                            style={{ color: "var(--ink)" }}
                            title="Click to expand details"
                          >
                            {t.title}
                            <span className="ml-1.5 font-mono-tech text-[0.55rem]" style={{ color: "var(--ink-muted)" }}>
                              {expandedTicketId === t.id ? "▲" : "▼"}
                            </span>
                          </button>
                        </td>
                        <td>
                          <div className="font-semibold text-xs whitespace-nowrap" style={{ color: "var(--ink)" }}>{t.requestedBy.name}</div>
                          <div className="font-mono-tech text-[0.55rem]" style={{ color: "var(--ink-muted)" }}>{t.requestedBy.regNumber}</div>
                        </td>
                        <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{t.division}</td>
                        <td className="font-display font-black italic whitespace-nowrap" style={{ color: "#FF4F00" }}>
                          {fmtAmount(t.amount)}
                        </td>
                        <td className="text-xs max-w-[200px]">
                          <div className="truncate" style={{ color: "var(--ink-soft)" }}>{t.whatNeeded}</div>
                          <div className="truncate" style={{ color: "var(--ink-muted)" }}>{t.whyNeeded}</div>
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
                                style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", color: "#1d4ed8" }}
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleTicketAction(t.id, "REJECTED")}
                                className="vd-btn vd-btn-xs"
                                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#b91c1c" }}
                              >
                                Reject
                              </button>
                            </div>
                          )}
                          {t.status === "APPROVED" && (
                            <button
                              onClick={() => handleTicketAction(t.id, "DISBURSED")}
                              className="vd-btn vd-btn-xs whitespace-nowrap"
                              style={{ background: "rgba(168,85,247,0.1)", border: "1px solid rgba(168,85,247,0.3)", color: "#7e22ce" }}
                            >
                              Mark Disbursed
                            </button>
                          )}
                          {t.status === "DISBURSED" && (
                            <button
                              onClick={() => {
                                setLinkTicketId(linkTicketId === t.id ? null : t.id);
                                setLpForm({ vehicleId: t.vehicleId ?? "", partName: t.title, category: t.division, quantity: "1", cost: String(t.amount), vendor: "" });
                              }}
                              className="vd-btn vd-btn-xs whitespace-nowrap"
                              style={{ background: "rgba(79,70,229,0.1)", border: "1px solid rgba(79,70,229,0.3)", color: "#4338ca" }}
                            >
                              → Log Part
                            </button>
                          )}
                        </td>
                      </tr>
                      {expandedTicketId === t.id && (
                        <tr style={{ background: "var(--bg-tint)" }}>
                          <td colSpan={7} className="px-6 pb-5 pt-2">
                            <div className="space-y-3 pl-3" style={{ borderLeft: "2px solid var(--orange-mid)" }}>
                              <div>
                                <div className="font-mono-tech text-[0.55rem] uppercase tracking-widest mb-1" style={{ color: "var(--ink-muted)" }}>What is Needed</div>
                                <div className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>{t.whatNeeded}</div>
                              </div>
                              <div>
                                <div className="font-mono-tech text-[0.55rem] uppercase tracking-widest mb-1" style={{ color: "var(--ink-muted)" }}>Why is it Needed</div>
                                <div className="text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>{t.whyNeeded}</div>
                              </div>
                              <div className="font-mono-tech text-[0.58rem]" style={{ color: "var(--ink-muted)" }}>
                                Raised by {t.requestedBy.name} · {fmt(t.createdAt)}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                      {linkTicketId === t.id && (
                        <tr key={`link-${t.id}`} style={{ background: "var(--bg-tint)" }}>
                          <td colSpan={7} className="p-4">
                            <div className="vd-eyebrow text-[0.5rem] mb-3">Log disbursed ticket as a vehicle part purchase</div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                              <select value={lpForm.vehicleId} onChange={e => setLpForm(f => ({ ...f, vehicleId: e.target.value }))} className="vd-select">
                                <option value="">Select Vehicle *</option>
                                {(adminData?.vehicles ?? []).map(v => (
                                  <option key={v.id} value={v.id}>{v.code} — {v.name}</option>
                                ))}
                              </select>
                              <input value={lpForm.partName} onChange={e => setLpForm(f => ({ ...f, partName: e.target.value }))} placeholder="Part Name *" className="vd-input" />
                              <input value={lpForm.category} onChange={e => setLpForm(f => ({ ...f, category: e.target.value }))} placeholder="Category *" className="vd-input" />
                              <input type="number" value={lpForm.quantity} onChange={e => setLpForm(f => ({ ...f, quantity: e.target.value }))} placeholder="Qty" className="vd-input" />
                              <input type="number" value={lpForm.cost} onChange={e => setLpForm(f => ({ ...f, cost: e.target.value }))} placeholder="Cost (₹) *" className="vd-input" />
                              <input value={lpForm.vendor} onChange={e => setLpForm(f => ({ ...f, vendor: e.target.value }))} placeholder="Vendor (optional)" className="vd-input" />
                            </div>
                            <button
                              onClick={handleLinkTicketToPart}
                              disabled={lpSaving || !lpForm.vehicleId || !lpForm.partName || !lpForm.category || !lpForm.cost}
                              className="vd-btn vd-btn-primary vd-btn-xs mt-3 disabled:opacity-60"
                            >
                              {lpSaving ? "Logging…" : "Log to Vehicle Parts"}
                            </button>
                          </td>
                        </tr>
                      )}
                      </Fragment>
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
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Workshop</div>
                <h2 className="vd-heading text-2xl">Vehicles &amp; Part Logs</h2>
              </div>
              <button
                onClick={() => { setCreateVehicleOpen(!createVehicleOpen); setCvError(""); }}
                className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" />
                {createVehicleOpen ? "Cancel" : "New Vehicle"}
              </button>
            </div>

            {/* Create Vehicle Form */}
            {createVehicleOpen && (
              <div className="vd-card p-5 space-y-4">
                <div className="vd-eyebrow text-[0.55rem]">Register New Vehicle / Kart ID</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <input value={cvForm.code} onChange={e => setCvForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="Vehicle Code * (e.g. VD-CV-27)" className="vd-input font-mono-tech" />
                  <input value={cvForm.name} onChange={e => setCvForm(f => ({ ...f, name: e.target.value }))} placeholder="Vehicle Name *" className="vd-input" />
                  <select value={cvForm.division} onChange={e => setCvForm(f => ({ ...f, division: e.target.value }))} className="vd-select">
                    <option value="CV">Combustion Vehicle (CV)</option>
                    <option value="EV">Electric Vehicle (EV)</option>
                  </select>
                  <input value={cvForm.season} onChange={e => setCvForm(f => ({ ...f, season: e.target.value }))} placeholder="Season (e.g. 2025-26)" className="vd-input" />
                  <select value={cvForm.status} onChange={e => setCvForm(f => ({ ...f, status: e.target.value }))} className="vd-select">
                    <option value="IN_BUILD">In Build</option>
                    <option value="TESTING">Testing</option>
                    <option value="RETIRED">Retired</option>
                  </select>
                </div>
                {cvError && <p className="font-mono-tech text-[0.65rem]" style={{ color: "#b91c1c" }}>{cvError}</p>}
                <button
                  onClick={handleCreateVehicle}
                  disabled={cvSaving || !cvForm.code || !cvForm.name}
                  className="vd-btn vd-btn-primary vd-btn-sm disabled:opacity-60"
                >
                  {cvSaving ? "Creating…" : "Create Vehicle"}
                </button>
              </div>
            )}

            {(adminData?.vehicles ?? []).map((v) => (
              <div key={v.id} className="vd-card overflow-hidden">
                <div className="p-5 flex items-center justify-between gap-4" style={{ borderBottom: "1px solid var(--line)" }}>
                  <div className="flex items-center gap-3">
                    <Car className="w-5 h-5" style={{ color: "#FF4F00" }} />
                    <div>
                      <div className="font-display font-black italic text-xl" style={{ color: "var(--ink)" }}>{v.code}</div>
                      <div className="text-sm" style={{ color: "var(--ink-soft)" }}>{v.name}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={STATUS_BADGE[v.status] ?? "vd-badge vd-badge-gray"}>{v.status.replace("_", " ")}</span>
                    <span className="font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>{v.season}</span>
                    <button
                      onClick={() => setAddPartVehicleId(addPartVehicleId === v.id ? null : v.id)}
                      className="vd-btn vd-btn-xs flex items-center gap-1.5"
                      style={{ background: "var(--orange-soft)", border: "1px solid var(--orange-mid)", color: "#FF4F00" }}
                    >
                      <Plus className="w-3 h-3" />
                      Add Part
                    </button>
                  </div>
                </div>

                {addPartVehicleId === v.id && (
                  <div className="p-5 space-y-3" style={{ background: "var(--bg-tint)", borderBottom: "1px solid var(--line)" }}>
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
                          <td colSpan={6} className="text-center font-mono-tech text-xs uppercase py-6" style={{ color: "var(--ink-muted)" }}>
                            No parts logged yet
                          </td>
                        </tr>
                      ) : (
                        v.parts.map((p) => (
                          <tr key={p.id}>
                            <td className="font-medium" style={{ color: "var(--ink)" }}>{p.partName}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{p.category}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{p.quantity}</td>
                            <td className="font-mono-tech text-xs font-semibold" style={{ color: "#FF4F00" }}>{fmtAmount(p.cost)}</td>
                            <td className="text-xs" style={{ color: "var(--ink-muted)" }}>{p.vendor || "—"}</td>
                            <td className="font-mono-tech text-xs" style={{ color: "var(--ink-muted)" }}>{fmt(p.purchasedAt)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 flex justify-end font-mono-tech text-xs" style={{ borderTop: "1px solid var(--line)", color: "var(--ink-soft)" }}>
                  Total parts cost:&nbsp;
                  <span className="font-bold" style={{ color: "#FF4F00" }}>{fmtAmount(v.parts.reduce((s, p) => s + p.cost, 0))}</span>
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
                      ? { background: "var(--orange-soft)", border: "1px solid #FF4F00", color: "#FF4F00" }
                      : { background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--ink-muted)" }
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
                          <span className="font-semibold" style={{ color: "var(--ink)" }}>{a.fullName}</span>
                          <span className="font-mono-tech text-xs" style={{ color: "var(--ink-soft)" }}>{a.regNumber}</span>
                          <span className={STATUS_BADGE[a.status] ?? "vd-badge vd-badge-gray"}>{a.status}</span>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>
                          <span>{a.email}</span>
                          <span>{a.phone}</span>
                          <span>{a.yearOfStudy}</span>
                          <span className="font-semibold" style={{ color: "#FF4F00" }}>{a.division} / {a.subTeam}</span>
                        </div>
                        <p className="text-xs mt-2 max-w-xl" style={{ color: "var(--ink-soft)" }}>{a.motivation}</p>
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
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="font-mono-tech text-[0.6rem]" style={{ color: "var(--ink-muted)" }}>{fmt(a.createdAt)}</span>
                      {a.emailLog && (
                        <span className="font-mono-tech text-[0.55rem] truncate max-w-xs" style={{ color: a.emailLog.includes("not sent") || a.emailLog.includes("failed") ? "#b91c1c" : "#0f766e" }}>
                          ✉ {a.emailLog}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ═══ TASKS ═══════════════════════════════════════════════════════════ */}
        {activeTab === "tasks" && (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="vd-eyebrow mb-1">Work Management</div>
                <h2 className="vd-heading text-2xl">Task Assignments</h2>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex" style={{ border: "1px solid var(--line-strong)", borderRadius: 8, overflow: "hidden", background: "var(--surface)" }}>
                  {(["ALL", "PENDING", "OVERDUE", "DONE"] as const).map(f => (
                    <button key={f} onClick={() => setTaskFilter(f)}
                      className="px-3 py-1.5 font-mono-tech text-[0.55rem] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                      style={{ background: taskFilter === f ? "#FF4F00" : "transparent", color: taskFilter === f ? "#fff" : "var(--ink-muted)" }}>
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    if (!showCreateTask) {
                      setTaskForm({ title: "", description: "", deadline: "", priority: "NORMAL", attachmentUrl: "", attachmentLabel: "" });
                      setTaskAssignees([]);
                    }
                    setShowCreateTask(!showCreateTask);
                    setTaskError("");
                  }}
                  className="vd-btn vd-btn-primary vd-btn-sm flex items-center gap-2">
                  <Plus className="w-3.5 h-3.5" />{showCreateTask ? "Cancel" : "New Task"}
                </button>
              </div>
            </div>

            {/* Create Task Form */}
            {showCreateTask && (
              <div className="vd-card p-5 space-y-4">
                <div className="vd-eyebrow text-[0.55rem]">New Task Assignment</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="Task Title *" className="vd-input" style={{ gridColumn: "1 / -1" }} />
                  <input value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Description (optional)" className="vd-input" style={{ gridColumn: "1 / -1" }} />
                  <div>
                    <label className="vd-label">Deadline *</label>
                    <input type="datetime-local" value={taskForm.deadline}
                      onChange={e => setTaskForm(f => ({ ...f, deadline: e.target.value }))} className="vd-input" />
                  </div>
                  <select value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}
                    className="vd-select self-end">
                    <option value="LOW">Low Priority</option>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High Priority</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                  <input value={taskForm.attachmentUrl} onChange={e => setTaskForm(f => ({ ...f, attachmentUrl: e.target.value }))}
                    placeholder="Attachment URL (optional)" className="vd-input" />
                  <input value={taskForm.attachmentLabel} onChange={e => setTaskForm(f => ({ ...f, attachmentLabel: e.target.value }))}
                    placeholder="Attachment Label (e.g. Brief Doc)" className="vd-input" />
                </div>
                <div>
                  <div className="font-mono-tech text-[0.55rem] uppercase tracking-wider mb-2" style={{ color: "var(--ink-muted)" }}>
                    Assign To * — click names to toggle
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-0.5">
                    {(adminData?.users ?? []).map(u => {
                      const sel = taskAssignees.includes(u.id);
                      return (
                        <button key={u.id} type="button"
                          onClick={() => setTaskAssignees(prev => sel ? prev.filter(id => id !== u.id) : [...prev, u.id])}
                          className="font-mono-tech text-[0.55rem] uppercase tracking-wider px-2.5 py-1.5 transition-all cursor-pointer"
                          style={{ border: `1px solid ${sel ? "#FF4F00" : "var(--line-strong)"}`, background: sel ? "var(--orange-soft)" : "var(--surface)", color: sel ? "#FF4F00" : "var(--ink-muted)", borderRadius: 6 }}>
                          {u.name}<span style={{ opacity: 0.65 }}> · {u.division}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {taskError && <p className="font-mono-tech text-[0.65rem]" style={{ color: "#b91c1c" }}>{taskError}</p>}
                <button onClick={handleCreateTask}
                  disabled={taskSaving || !taskForm.title.trim() || !taskForm.deadline || !taskAssignees.length}
                  className="vd-btn vd-btn-primary vd-btn-sm disabled:opacity-60">
                  {taskSaving ? "Creating…" : "Assign Task"}
                </button>
              </div>
            )}

            {/* Task List */}
            {tasks.length === 0 ? (
              <div className="vd-card p-12 flex flex-col items-center gap-3">
                <ClipboardList className="w-10 h-10" style={{ color: "var(--line-strong)" }} />
                <p className="font-mono-tech text-xs uppercase tracking-widest" style={{ color: "var(--ink-muted)" }}>No tasks assigned yet</p>
                <p className="font-mono-tech text-[0.55rem] uppercase tracking-wider text-center" style={{ color: "var(--ink-muted)", maxWidth: 240 }}>
                  Use &quot;New Task&quot; to assign work to team members with deadlines
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {([
                  { label: "Overdue",   color: "#b91c1c", filterKey: "OVERDUE" as const,
                    test: (t: Task) => t.assignments.some(a => a.status === "PENDING") && new Date(t.deadline) < new Date() },
                  { label: "Upcoming",  color: "#FF4F00", filterKey: "PENDING" as const,
                    test: (t: Task) => t.assignments.some(a => a.status === "PENDING") && new Date(t.deadline) >= new Date() },
                  { label: "Completed", color: "#0f766e", filterKey: "DONE" as const,
                    test: (t: Task) => t.assignments.every(a => a.status === "DONE") },
                ]).map(({ label, color, filterKey, test }) => {
                  if (taskFilter !== "ALL" && taskFilter !== filterKey) return null;
                  const sectionTasks = tasks.filter(test);
                  if (!sectionTasks.length) return null;
                  return (
                    <div key={label} className="space-y-2">
                      <div className="flex items-center gap-2 font-mono-tech text-[0.55rem] font-bold uppercase tracking-widest" style={{ color }}>
                        <div style={{ width: 18, height: 1, background: color, opacity: 0.6 }} />
                        {label} <span style={{ opacity: 0.65 }}>({sectionTasks.length})</span>
                      </div>
                      {sectionTasks.map(t => {
                        const dl = new Date(t.deadline);
                        const msLeft = dl.getTime() - Date.now();
                        const daysLeft = Math.round(msLeft / 86400000);
                        const isOver = msLeft < 0;
                        type PColor = { border: string; text: string; bg: string };
                        const prioMap: Record<string, PColor> = {
                          LOW:    { border: "rgba(10,10,10,0.18)",  text: "var(--ink-muted)", bg: "var(--bg-tint)" },
                          NORMAL: { border: "rgba(37,99,235,0.35)", text: "#1d4ed8",          bg: "rgba(59,130,246,0.08)"  },
                          HIGH:   { border: "rgba(255,79,0,0.4)",   text: "#c2410c",          bg: "rgba(255,79,0,0.08)"  },
                          URGENT: { border: "rgba(220,38,38,0.4)",  text: "#b91c1c",          bg: "rgba(239,68,68,0.08)" },
                        };
                        const pc = prioMap[t.priority] ?? prioMap.LOW;
                        const dColor = isOver ? "#b91c1c" : daysLeft <= 1 ? "#c2410c" : daysLeft <= 3 ? "#92540c" : "var(--ink-muted)";
                        const dLabel = isOver ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? "Due today" : `in ${daysLeft}d`;
                        const atts = t.attachments
                          ? (JSON.parse(t.attachments) as { type: string; name: string; url?: string }[])
                          : ([] as { type: string; name: string; url?: string }[]);
                        return (
                          <div key={t.id} className="vd-card overflow-hidden" style={{ borderLeft: `3px solid ${pc.border}` }}>
                            <div className="p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{t.title}</span>
                                    <span className="font-mono-tech text-[0.5rem] font-bold uppercase tracking-wider px-1.5 py-0.5"
                                      style={{ border: `1px solid ${pc.border}`, color: pc.text, background: pc.bg, borderRadius: 4 }}>
                                      {t.priority}
                                    </span>
                                    <span className="font-mono-tech text-[0.5rem] font-semibold uppercase tracking-wider" style={{ color: dColor }}>
                                      ⏱ {dLabel}
                                    </span>
                                  </div>
                                  {t.description && (
                                    <p className="text-xs mb-2 leading-relaxed" style={{ color: "var(--ink-muted)" }}>{t.description}</p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-tech text-[0.58rem]" style={{ color: "var(--ink-muted)" }}>
                                    <span>By {t.creator.name} · {t.creator.designation}</span>
                                    <span>Due {dl.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                                    {atts.map((att, ai) => (
                                      <a key={ai} href={att.url} target="_blank" rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 hover:underline"
                                        style={{ color: "#FF4F00" }}>
                                        <Link2 className="w-3 h-3" />{att.name}
                                      </a>
                                    ))}
                                  </div>
                                </div>
                                <button onClick={() => handleDeleteTask(t.id)} title="Delete task"
                                  className="shrink-0 p-1.5 rounded-lg transition-colors cursor-pointer"
                                  style={{ color: "var(--ink-muted)", border: "1px solid var(--line)" }}
                                  onMouseEnter={e => { e.currentTarget.style.color = "#b91c1c"; e.currentTarget.style.borderColor = "rgba(220,38,38,0.4)"; }}
                                  onMouseLeave={e => { e.currentTarget.style.color = "var(--ink-muted)"; e.currentTarget.style.borderColor = "var(--line)"; }}>
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {/* Per-assignee status */}
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {t.assignments.map(a => {
                                  const done = a.status === "DONE";
                                  const ca = a.completedAt ? new Date(a.completedAt) : null;
                                  const lateDays = ca
                                    ? Math.round((ca.getTime() - dl.getTime()) / 86400000)
                                    : !done ? Math.round((Date.now() - dl.getTime()) / 86400000) : 0;
                                  const wasLate = ca ? ca > dl : (!done && new Date() > dl);
                                  return (
                                    <div key={a.id} className="inline-flex items-center gap-1.5 px-2 py-1"
                                      style={{
                                        border: `1px solid ${done ? "rgba(16,185,129,0.3)" : wasLate ? "rgba(220,38,38,0.3)" : "var(--line)"}`,
                                        borderRadius: 6,
                                        background: done ? "rgba(16,185,129,0.08)" : wasLate ? "rgba(239,68,68,0.06)" : "var(--bg-tint)",
                                      }}>
                                      <span className="font-mono-tech text-[0.55rem] uppercase font-semibold" style={{ color: done ? "#0f766e" : wasLate ? "#b91c1c" : "var(--ink-soft)" }}>
                                        {done ? "✓" : "⏳"} {a.assignee.name}
                                      </span>
                                      {done && ca && (
                                        <span className="font-mono-tech text-[0.5rem]" style={{ color: wasLate ? "#c2410c" : "#0f766e" }}>
                                          {Math.abs(lateDays) === 0 ? "on time" : lateDays > 0 ? `+${lateDays}d late` : `${Math.abs(lateDays)}d early`}
                                        </span>
                                      )}
                                      {!done && wasLate && (
                                        <span className="font-mono-tech text-[0.5rem]" style={{ color: "#b91c1c" }}>{lateDays}d late</span>
                                      )}
                                    </div>
                                  );
                                })}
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
      </main>
    </div>
  );
}
