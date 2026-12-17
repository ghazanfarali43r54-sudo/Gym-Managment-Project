"use client";

import Link from "next/link";
import { useSchedule } from "@/hooks/schedulehooks/useSchedule";
import { useNow } from "@/hooks/schedulehooks/schedulehooks/useNow";
import {
  dayKeyFromDate,
  dayLabel,
  formatTime,
  minutesOfDay,
  toMinutes,
} from "@/utils/schedule/scheduleUtils";

type State = "done" | "ongoing" | "upcoming";

const stateStyle: Record<State, string> = {
  done: "bg-[#800020]/5 text-[#800020]/50",
  ongoing: "bg-[#800020] text-white",
  upcoming: "bg-[#800020]/10 text-[#800020]",
};

const stateLabel: Record<State, string> = {
  done: "Done",
  ongoing: "Ongoing",
  upcoming: "Upcoming",
};

export default function TodayScheduleCard() {
  const { byDay, conflicts, loading, error, load } = useSchedule();
  const now = useNow();

  const today = now ? dayKeyFromDate(now) : null;
  const nowMin = now ? minutesOfDay(now) : null;
  const todayClasses = today ? byDay[today] : [];

  const getState = (start: string, end: string): State => {
    if (nowMin === null) return "upcoming";
    if (nowMin >= toMinutes(end)) return "done";
    if (nowMin >= toMinutes(start)) return "ongoing";
    return "upcoming";
  };

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#800020]/10">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#800020]">Today&apos;s Schedule</h2>
          <p className="text-xs text-[#800020]/60">{today ? dayLabel(today) : "\u00A0"}</p>
        </div>
        <Link href="/admin/schedule" className="text-sm font-semibold text-[#800020] hover:underline">
          View all
        </Link>
      </div>

      {loading || !today ? (
        <p className="py-6 text-center text-sm text-[#800020]/50">Loading...</p>
      ) : error ? (
        <div className="py-6 text-center text-sm">
          <p className="text-red-600">{error}</p>
          <button onClick={load} className="mt-2 font-semibold text-[#800020] underline">
            Retry
          </button>
        </div>
      ) : todayClasses.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#800020]/50">No classes today</p>
      ) : (
        <ul className="space-y-2">
          {todayClasses.map((c) => {
            const state = getState(c.startTime, c.endTime);
            return (
              <li
                key={c._id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-[#faf7f2] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#800020]">{c.name}</p>
                  <p className="truncate text-xs text-[#800020]/60">
                    {formatTime(c.startTime)} - {formatTime(c.endTime)}
                    {c.trainer?.name ? ` • ${c.trainer.name}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${stateStyle[state]}`}>
                    {stateLabel[state]}
                  </span>
                  <span className="text-[11px] text-[#800020]/60">
                    {c.enrolledCount}/{c.capacity}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {conflicts.length > 0 && (
        <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-700">
          {conflicts.length} trainer schedule conflict{conflicts.length > 1 ? "s" : ""} found.{" "}
          <Link href="/admin/schedule" className="font-semibold underline">Review</Link>
        </p>
      )}
    </section>
  );
}