import { useCallback, useEffect, useMemo, useState } from "react";
import {
  checkOutMember,
  listAttendance,
  saveAttendance,
  type AttendanceRecord,
  type AttendanceStatus,
} from "@/features/attendance/adminAttendanceApi";

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function useAdminAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [date, setDate] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [savingMemberId, setSavingMemberId] = useState("");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // Resolve the gym user's local date after hydration to keep server markup stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(localDateValue());
  }, []);

  useEffect(() => {
    let active = true;
    if (!date) return;

    const load = async () => {
      // The loading state is tied to this date-specific request lifecycle.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      setError("");
      try {
        const response = await listAttendance(date);
        if (!response.ok) {
          throw new Error(response.data?.message || "Unable to load attendance.");
        }
        const rows = response.data?.data;
        if (active) setRecords(Array.isArray(rows) ? rows : []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load attendance.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [date, refreshKey]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesQuery =
        !query ||
        record.name.toLowerCase().includes(query) ||
        record.email.toLowerCase().includes(query) ||
        record.trainer.toLowerCase().includes(query);
      return matchesQuery && (statusFilter === "all" || record.status === statusFilter);
    });
  }, [records, search, statusFilter]);

  const presentCount = records.filter((record) => record.status === "present").length;
  const lateCount = records.filter((record) => record.status === "late").length;
  const absentCount = records.filter((record) => record.status === "absent").length;
  const checkedInCount = presentCount + lateCount;
  const attendanceRate = records.length
    ? Math.round((checkedInCount / records.length) * 100)
    : 0;

  const updateRecord = useCallback(
    async (memberId: string, status: AttendanceStatus | "check-out") => {
      setSavingMemberId(memberId);
      setError("");
      try {
        const response =
          status === "check-out"
            ? await checkOutMember(memberId, date)
            : await saveAttendance(memberId, date, status);
        if (!response.ok) {
          throw new Error(response.data?.message || "Unable to update attendance.");
        }
        setRefreshKey((value) => value + 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to update attendance.");
      } finally {
        setSavingMemberId("");
      }
    },
    [date]
  );

  return {
    records,
    filteredRecords,
    date,
    setDate,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    loading,
    savingMemberId,
    error,
    presentCount,
    lateCount,
    absentCount,
    checkedInCount,
    attendanceRate,
    refresh: () => setRefreshKey((value) => value + 1),
    updateRecord,
  };
}
