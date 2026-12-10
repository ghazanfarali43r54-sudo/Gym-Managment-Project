import { adminApiFetch } from "@/lib/api";

export type AttendanceStatus = "present" | "late" | "absent";
export type AttendanceRecord = {
  id: string;
  name: string;
  email: string;
  photo: string;
  trainer: string;
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
};

export async function listAttendance(date: string) {
  return adminApiFetch(`/api/admin/attendance?date=${encodeURIComponent(date)}`);
}

export async function saveAttendance(
  memberId: string,
  date: string,
  status: AttendanceStatus
) {
  return adminApiFetch(`/api/admin/attendance/${encodeURIComponent(memberId)}`, {
    method: "PATCH",
    body: JSON.stringify({ date, status }),
  });
}

export async function checkOutMember(memberId: string, date: string) {
  return adminApiFetch(`/api/admin/attendance/${encodeURIComponent(memberId)}`, {
    method: "PATCH",
    body: JSON.stringify({ date, action: "check-out" }),
  });
}
