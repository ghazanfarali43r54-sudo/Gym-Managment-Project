"use client";

import { useSettings } from "@/lib/SettingsContext";
import AdminShell from "@/components/admin/AdminShell";
import { useAdminAttendance } from "@/hooks/attendance/useAdminAttendance";
import type { AttendanceRecord, AttendanceStatus } from "@/features/attendance/adminAttendanceApi";

const statusLabels: Record<AttendanceStatus, string> = {
  present: "Present",
  late: "Late",
  absent: "Absent",
};

function formatTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}

function escapeCsv(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function exportCsv(records: AttendanceRecord[], date: string) {
  const rows = [
    ["Member", "Email", "Trainer", "Date", "Check in", "Check out", "Status"],
    ...records.map((record) => [
      record.name,
      record.email,
      record.trainer,
      date,
      record.checkIn ? new Date(record.checkIn).toLocaleTimeString() : "",
      record.checkOut ? new Date(record.checkOut).toLocaleTimeString() : "",
      statusLabels[record.status],
    ]),
  ];
  const csv = rows.map((row) => row.map((cell) => escapeCsv(String(cell))).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `attendance-${date}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function MetricCard({
  label,
  value,
  detail,
  tone,
  icon,
}: {
  label: string;
  value: string | number;
  detail: string;
  tone: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-[#eee7e5] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#292323]">{value}</p>
          <p className="mt-1 text-xs text-slate-400">{detail}</p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg ${tone}`} aria-hidden>
          {icon}
        </span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: AttendanceStatus }) {
  const styles: Record<AttendanceStatus, string> = {
    present: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    late: "bg-amber-50 text-amber-700 ring-amber-600/15",
    absent: "bg-slate-100 text-slate-600 ring-slate-500/15",
  };
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}

export default function AttendancePageContent() {
  const { settings } = useSettings();
  const gymName = settings?.general?.gymName?.trim() || "Gym Management";
  const attendance = useAdminAttendance();

  return (
    <AdminShell>
      <main className="min-h-full bg-[#f8f6f2] px-4 py-6 text-[#292323] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1440px]">
          <header className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#913d4c]">{gymName} <span className="mx-1 text-slate-300">/</span> Admin</p>
              <h1 className="text-2xl font-bold tracking-tight text-[#292323] sm:text-3xl">Attendance</h1>
              <p className="mt-1 text-sm text-slate-500">Review daily check-ins and keep member attendance up to date.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={attendance.refresh} disabled={attendance.loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e5dcd8] bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
                <span aria-hidden>↻</span> Refresh
              </button>
              <button type="button" onClick={() => exportCsv(attendance.filteredRecords, attendance.date)} disabled={!attendance.filteredRecords.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#800020] px-4 text-sm font-semibold text-white transition hover:bg-[#680019] disabled:cursor-not-allowed disabled:opacity-50">
                <span aria-hidden>↓</span> Export CSV
              </button>
            </div>
          </header>

          <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Attendance summary">
            <MetricCard label="Active members" value={attendance.records.length} detail="Eligible for attendance" tone="bg-[#fbedf0] text-[#800020]" icon="♙" />
            <MetricCard label="Checked in" value={attendance.checkedInCount} detail={`${attendance.attendanceRate}% of active members`} tone="bg-emerald-50 text-emerald-700" icon="✓" />
            <MetricCard label="Late arrivals" value={attendance.lateCount} detail="Members marked late" tone="bg-amber-50 text-amber-700" icon="◷" />
            <MetricCard label="Not checked in" value={attendance.absentCount} detail="Absent for selected date" tone="bg-slate-100 text-slate-600" icon="—" />
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#eee7e5] bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-[#f0eae8] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-bold text-[#292323]">Daily attendance</h2>
                <p className="mt-1 text-sm text-slate-500">{attendance.date ? formatDate(attendance.date) : "Loading date…"} <span className="mx-1 text-slate-300">·</span> {attendance.records.length} active members</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-[180px_minmax(240px,1fr)] lg:w-[520px]">
                <label className="sr-only" htmlFor="attendance-date">Attendance date</label>
                <input id="attendance-date" type="date" value={attendance.date} onChange={(event) => attendance.setDate(event.target.value)} className="h-10 rounded-xl border border-[#e5dcd8] bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#913d4c] focus:ring-2 focus:ring-[#913d4c]/10" />
                <label className="sr-only" htmlFor="attendance-search">Search attendance</label>
                <input id="attendance-search" value={attendance.search} onChange={(event) => attendance.setSearch(event.target.value)} placeholder="Search member, email, or trainer" className="h-10 rounded-xl border border-[#e5dcd8] bg-white px-3 text-sm outline-none placeholder:text-slate-400 focus:border-[#913d4c] focus:ring-2 focus:ring-[#913d4c]/10" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap gap-2" aria-label="Filter by attendance status">
                {[["all", "All"], ["present", "Present"], ["late", "Late"], ["absent", "Absent"]].map(([value, label]) => (
                  <button key={value} type="button" onClick={() => attendance.setStatusFilter(value)} aria-pressed={attendance.statusFilter === value} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${attendance.statusFilter === value ? "bg-[#800020] text-white" : "bg-[#f6f3f1] text-slate-600 hover:bg-[#eee7e5]"}`}>
                    {label}{value === "present" ? ` ${attendance.presentCount}` : value === "late" ? ` ${attendance.lateCount}` : value === "absent" ? ` ${attendance.absentCount}` : ""}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">{attendance.filteredRecords.length} of {attendance.records.length} members</p>
            </div>

            {attendance.error && (
              <div role="alert" className="mx-5 mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:mx-6">{attendance.error}</div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left">
                <thead className="bg-[#faf8f7] text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold sm:px-6">Member</th>
                    <th className="px-4 py-3 font-semibold">Trainer</th>
                    <th className="px-4 py-3 font-semibold">Check in</th>
                    <th className="px-4 py-3 font-semibold">Check out</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold sm:px-6">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0eae8]">
                  {attendance.loading ? (
                    <tr><td colSpan={6} className="px-6 py-16 text-center text-sm text-slate-500"><span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#800020]/20 border-t-[#800020] align-[-3px]" />Loading attendance…</td></tr>
                  ) : attendance.filteredRecords.map((record) => {
                    const busy = attendance.savingMemberId === record.id;
                    return (
                      <tr key={record.id} className="transition hover:bg-[#fdfbfa]">
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            {record.photo ? <img src={record.photo} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fbedf0] text-sm font-bold text-[#800020]">{record.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>}
                            <div><p className="text-sm font-semibold text-[#292323]">{record.name}</p><p className="mt-0.5 text-xs text-slate-500">{record.email}</p></div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">{record.trainer}</td>
                        <td className="px-4 py-4 text-sm font-medium text-slate-700">{formatTime(record.checkIn)}</td>
                        <td className="px-4 py-4 text-sm font-medium text-slate-700">{formatTime(record.checkOut)}</td>
                        <td className="px-4 py-4"><StatusPill status={record.status} /></td>
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex justify-end gap-1.5">
                            <button type="button" disabled={busy} title="Mark present" onClick={() => void attendance.updateRecord(record.id, "present")} className="rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">Present</button>
                            <button type="button" disabled={busy} title="Mark late" onClick={() => void attendance.updateRecord(record.id, "late")} className="rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50">Late</button>
                            <button type="button" disabled={busy} title="Mark absent" onClick={() => void attendance.updateRecord(record.id, "absent")} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Absent</button>
                            {record.status !== "absent" && !record.checkOut && (
                              <button type="button" disabled={busy} title="Record check out" onClick={() => void attendance.updateRecord(record.id, "check-out")} className="rounded-lg border border-[#e5dcd8] px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Check out</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!attendance.loading && attendance.filteredRecords.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbedf0] text-xl text-[#800020]">✓</div><p className="mt-3 text-sm font-semibold text-[#292323]">No members found</p><p className="mt-1 text-xs text-slate-500">Try another date or adjust your search and filters.</p></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </AdminShell>
  );
}
