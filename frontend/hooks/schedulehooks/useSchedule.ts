"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { listClasses } from "@/features/classes/classApi";
import type { GymClass } from "@/types/admin/classes/class.types";
import { findConflicts, groupByDay } from "@/utils/schedule/scheduleUtils";

export function useSchedule() {
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [loading, setLoading] = useState(true); // pehli load ke liye already true
  const [error, setError] = useState("");
  const [trainerFilter, setTrainerFilter] = useState("all");
  const [reloadKey, setReloadKey] = useState(0); // retry par effect dobara chalane ke liye

  // Data fetch effect ke andar hi hota hai. setState sirf await ke baad hota hai.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const list = await listClasses();
        if (cancelled) return;
        setClasses(Array.isArray(list) ? list : []);
        setError("");
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Could not load schedule");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    // Unmount ya naya fetch shuru hone par purani response ignore ho jaye
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Retry button ke liye (event handler mein setState theek hai)
  const load = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1); // effect dobara chalega
  }, []);

  const trainerOptions = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach((c) => c.trainer?._id && map.set(c.trainer._id, c.trainer.name));
    return [...map].map(([id, name]) => ({ id, name }));
  }, [classes]);

  const byDay = useMemo(
    () =>
      groupByDay(
        classes.filter(
          (c) =>
            c.status === "active" &&
            (trainerFilter === "all" || c.trainer?._id === trainerFilter)
        )
      ),
    [classes, trainerFilter]
  );

  const conflicts = useMemo(() => findConflicts(byDay), [byDay]);

  return {
    byDay,
    conflicts,
    loading,
    error,
    load,
    trainerOptions,
    trainerFilter,
    setTrainerFilter,
  };
}