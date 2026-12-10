import { Suspense } from "react";
import AttendancePageContent from "@/components/admin/attendance/AttendancePageContent";

export default function AdminAttendancePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading attendance…</div>}>
      <AttendancePageContent />
    </Suspense>
  );
}
