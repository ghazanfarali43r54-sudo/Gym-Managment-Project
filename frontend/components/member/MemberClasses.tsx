"use client";

import { Loader2 } from "lucide-react";
import { useMemberClasses } from "@/hooks/classhooks/useMemberClasses";
import { formatClassDays, formatClassTime, isClassFull, seatsLeft } from "@/utils/classes/classUtils";

export default function MemberClasses() {
  const { classes, loading, loadError, load, busyId, actionError, toggleEnrollment } = useMemberClasses();

  return (
    <section className="bg-[#FFFDF9] rounded-2xl border border-[#E8D8CF] overflow-hidden">
      <div className="bg-gradient-to-r from-[#641629] to-[#831F3C] text-white px-6 py-4">
        <h2 className="font-bold text-lg">▦ Gym Classes</h2>
      </div>

      <div className="p-5">
        {actionError && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </p>
        )}

        {loading ? (
          <p className="py-6 text-center text-sm text-gray-500">Loading classes...</p>
        ) : loadError ? (
          <div className="py-6 text-center">
            <p className="text-sm text-red-600">{loadError}</p>
            <button onClick={() => load()} className="mt-3 rounded-xl bg-[#641629] px-5 py-2 text-sm text-white">
              Try Again
            </button>
          </div>
        ) : classes.length === 0 ? (
          <div className="py-6 text-center">
            <div className="text-4xl">📅</div>
            <p className="font-semibold mt-3">No classes available right now</p>
            <p className="text-sm text-gray-500 mt-2">New classes will appear here once your gym adds them.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {classes.map((c) => {
              const full = isClassFull(c);
              const busy = busyId === c._id;
              const enrolled = Boolean(c.isEnrolled);
              return (
                <div key={c._id} className="flex flex-col rounded-xl border border-[#E8D8CF] bg-[#FAF0E9] p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-[#641629]">{c.name}</h3>
                    {enrolled && (
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        Enrolled
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm text-gray-600">👤 {c.trainer?.name ?? "No trainer"}</p>
                  <p className="mt-1 text-sm text-gray-600">📅 {formatClassDays(c.days)}</p>
                  <p className="mt-1 text-sm text-gray-600">
                    🕒 {formatClassTime(c.startTime)} – {formatClassTime(c.endTime)}
                  </p>
                  <p className="mt-3 text-xs text-gray-500">
                    {full ? "Class is full" : `${seatsLeft(c)} of ${c.capacity} seats left`}
                  </p>

                  <button
                    onClick={() => toggleEnrollment(c)}
                    disabled={busy || (!enrolled && full)}
                    className={`mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      enrolled
                        ? "border border-red-200 bg-white text-red-600 hover:bg-red-50"
                        : "bg-[#641629] text-white hover:bg-[#831F3C]"
                    }`}
                  >
                    {busy && <Loader2 size={15} className="animate-spin" />}
                    {enrolled ? "Cancel enrollment" : full ? "Full" : "Enroll"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}