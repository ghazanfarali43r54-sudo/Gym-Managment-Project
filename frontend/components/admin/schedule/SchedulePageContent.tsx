"use client";

import { useSchedule } from "@/hooks/schedulehooks/useSchedule";
import { useNow } from "@/hooks/schedulehooks/schedulehooks/useNow";
import {
  WEEK_DAYS,
  dayKeyFromDate,
  dayLabel,
  formatTime,
} from "@/utils/schedule/scheduleUtils";

export default function SchedulePageContent() {
  const {
    byDay, conflicts, loading, error, load,
    trainerOptions, trainerFilter, setTrainerFilter,
  } = useSchedule();
  const now = useNow();
  const today = now ? dayKeyFromDate(now) : null;

  if (loading) {
    return <p className="p-6 text-[#800020]/60">Loading schedule...</p>;
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error}</p>
        <button onClick={load} className="mt-2 font-semibold text-[#800020] underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 text-[#800020] sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">Weekly Schedule</h1>
        <select
          value={trainerFilter}
          onChange={(e) => setTrainerFilter(e.target.value)}
          className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#800020] shadow-sm ring-1 ring-[#800020]/10 outline-none focus:ring-2 focus:ring-[#800020]"
        >
          <option value="all">All trainers</option>
          {trainerOptions.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </div>

      {conflicts.length > 0 && (
        <div className="space-y-1 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          {conflicts.map((c, i) => (
            <p key={i}>
              {c.trainerName} has overlapping classes on {dayLabel(c.day)}:{" "}
              {c.first.name} and {c.second.name}
            </p>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {WEEK_DAYS.map((day) => (
          <section
            key={day}
            className={`rounded-3xl bg-white p-4 shadow-[0_2px_16px_rgba(128,0,32,0.06)] ring-1 ${
              day === today ? "ring-2 ring-[#800020]" : "ring-[#800020]/10"
            }`}
          >
            <h2 className="mb-3 flex items-center justify-between font-bold">
              {dayLabel(day)}
              {day === today && (
                <span className="rounded-full bg-[#800020] px-2 py-0.5 text-[10px] font-bold text-white">
                  Today
                </span>
              )}
            </h2>

            {byDay[day].length === 0 ? (
              <p className="text-sm text-[#800020]/50">No classes</p>
            ) : (
              <ul className="space-y-2">
                {byDay[day].map((c) => (
                  <li key={c._id} className="rounded-2xl bg-[#faf7f2] p-3 text-sm">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-[#800020]/65">
                      {formatTime(c.startTime)} - {formatTime(c.endTime)}
                    </p>
                    {c.trainer?.name && (
                      <p className="text-[#800020]/65">{c.trainer.name}</p>
                    )}
                    <p className="mt-1 text-xs font-semibold">
                      {c.enrolledCount}/{c.capacity} enrolled
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}