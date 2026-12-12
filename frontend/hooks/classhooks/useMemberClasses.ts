"use client";

import { useCallback, useEffect, useState } from "react";
import { cancelClassEnrollment, enrollInClass, listClasses } from "@/features/classes/classApi";
import type { GymClass } from "@/types/admin/classes/class.types";

export function useMemberClasses() {
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setLoadError("");
    try {
      const list = await listClasses();
      setClasses(Array.isArray(list) ? list : []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load classes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleEnrollment = async (gymClass: GymClass) => {
    setBusyId(gymClass._id);
    setActionError("");
    try {
      if (gymClass.isEnrolled) await cancelClassEnrollment(gymClass._id);
      else await enrollInClass(gymClass._id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Action failed");
    } finally {
      setBusyId("");
      await load(true); // seats aur status dobara sync
    }
  };

  return { classes, loading, loadError, load, busyId, actionError, toggleEnrollment };
}