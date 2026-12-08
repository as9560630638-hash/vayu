export type AttendanceMemberInput = {
  id: string;
  name: string;
  email: string;
  regNumber: string;
  accessRole: string; // "ADMIN" | "MEMBER"
  designation: string;
  division: string;
  subTeam: string;
};

export type AttendanceLogInput = {
  userId: string;
  date: string; // YYYY-MM-DD
  present: boolean;
  sessionType?: string;
};

export type RankedAttendanceEntry = AttendanceMemberInput & {
  rank: number;
  todayDate: string;
  todayPresent: boolean;
  todayOverridden: boolean;
  todaySessionType: string;
  defaultPresent: boolean;
  presentDays14d: number;
  totalDaysWindow: number;
  attendancePct14d: number;
  weightedScore14d: number;
  lastPresentDate: string | null;
  history14d: Array<{
    date: string;
    present: boolean;
    overridden: boolean;
    sessionType: string;
  }>;
};

/**
 * Role-based default attendance state before any manual toggle:
 * - ADMIN -> Present (true)
 * - MEMBER -> Absent (false)
 */
export function getDefaultPresentForRole(accessRole: string): boolean {
  return accessRole.toUpperCase() === "ADMIN";
}

/**
 * Formats a Date into YYYY-MM-DD in Asia/Kolkata (or local UTC+5:30).
 */
export function toISTDateString(date: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(date);
}

/**
 * Returns an ordered list of YYYY-MM-DD strings from oldest -> newest covering
 * `windowDays` ending at `referenceDate` (default 14 days = rolling last 2 weeks).
 */
export function getRollingWindowDates(referenceDate: string, windowDays = 14): string[] {
  const [y, m, d] = referenceDate.split("-").map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d));
  const dates: string[] = [];
  for (let offset = windowDays - 1; offset >= 0; offset--) {
    const dt = new Date(anchor.getTime() - offset * 86_400_000);
    dates.push(dt.toISOString().slice(0, 10));
  }
  return dates;
}

/**
 * Rolling 14-day live attendance ranking algorithm:
 * - Evaluates every member across the last 14 calendar days ending at `referenceDate`.
 * - Each day uses manual saved status if recorded; otherwise uses role default on `referenceDate`
 *   and for past days uses saved records (or role default only on days where attendance was taken).
 * - Sorts highest 14-day present frequency to the TOP and pushes lowest-present members DOWN:
 *   1. `presentDays14d` descending (more days present in last 2 weeks = higher rank)
 *   2. `weightedScore14d` descending (recency weight: today gets 14 pts .. 13 days ago gets 1 pt)
 *   3. `lastPresentDate` descending (most recently present higher)
 *   4. `regNumber` ascending (deterministic tie-break)
 */
export function rankAttendanceRoster(
  members: AttendanceMemberInput[],
  records: AttendanceLogInput[],
  referenceDate: string = toISTDateString(),
  windowDays = 14
): RankedAttendanceEntry[] {
  const dates = getRollingWindowDates(referenceDate, windowDays);
  const recordMap = new Map<string, AttendanceLogInput>();
  const activeDates = new Set<string>([referenceDate]);

  for (const rec of records) {
    recordMap.set(`${rec.userId}::${rec.date}`, rec);
    if (rec.date >= dates[0] && rec.date <= referenceDate) {
      activeDates.add(rec.date);
    }
  }

  const scored: RankedAttendanceEntry[] = members.map((member) => {
    const defaultPresent = getDefaultPresentForRole(member.accessRole);
    let presentDays14d = 0;
    let weightedScore14d = 0;
    let lastPresentDate: string | null = null;

    const history14d = dates.map((dateStr, idx) => {
      const rec = recordMap.get(`${member.id}::${dateStr}`);
      const overridden = Boolean(rec);
      const isActiveDay = activeDates.has(dateStr);
      // On active session days without an explicit row for this person, fall back to role default;
      // on unlogged empty days, default false unless today.
      const effectivePresent = rec
        ? rec.present
        : dateStr === referenceDate || isActiveDay
          ? defaultPresent
          : false;

      if (effectivePresent) {
        presentDays14d += 1;
        // idx = windowDays - 1 is today (max weight = windowDays), idx = 0 is oldest (weight = 1)
        weightedScore14d += idx + 1;
        lastPresentDate = dateStr;
      }

      return {
        date: dateStr,
        present: effectivePresent,
        overridden,
        sessionType: rec?.sessionType || "MEETING",
      };
    });

    const todayRec = recordMap.get(`${member.id}::${referenceDate}`);
    const todayPresent = todayRec ? todayRec.present : defaultPresent;

    return {
      ...member,
      rank: 0,
      todayDate: referenceDate,
      todayPresent,
      todayOverridden: Boolean(todayRec),
      todaySessionType: todayRec?.sessionType || "MEETING",
      defaultPresent,
      presentDays14d,
      totalDaysWindow: windowDays,
      attendancePct14d: Math.round((presentDays14d / windowDays) * 100),
      weightedScore14d,
      lastPresentDate,
      history14d,
    };
  });

  scored.sort((a, b) => {
    if (b.presentDays14d !== a.presentDays14d) {
      return b.presentDays14d - a.presentDays14d;
    }
    if (b.weightedScore14d !== a.weightedScore14d) {
      return b.weightedScore14d - a.weightedScore14d;
    }
    if (a.lastPresentDate !== b.lastPresentDate) {
      if (!a.lastPresentDate) return 1;
      if (!b.lastPresentDate) return -1;
      return b.lastPresentDate.localeCompare(a.lastPresentDate);
    }
    return a.regNumber.localeCompare(b.regNumber);
  });

  return scored.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
