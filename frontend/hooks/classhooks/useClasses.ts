"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteClass,
  listClassBookings,
  listClasses,
  listClassTrainers,
  saveClass,
} from "@/features/classes/classApi";
import type {
  ClassBookingMember,
  ClassPayload,
  ClassStatusFilter,
  ClassTrainer,
  GymClass,
} from "@/types/admin/classes/class.types";

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export function useClasses() {
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [trainers, setTrainers] = useState<ClassTrainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClassStatusFilter>("all");

  // null = band, "new" = nayi class, GymClass = edit
  const [formTarget, setFormTarget] = useState<GymClass | "new" | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<GymClass | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [bookingsTarget, setBookingsTarget] = useState<GymClass | null>(null);
  const [bookings, setBookings] = useState<ClassBookingMember[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setLoadError("");
    try {
      const [classList, trainerList] = await Promise.all([listClasses(), listClassTrainers()]);
      setClasses(Array.isArray(classList) ? classList : []);
      setTrainers(Array.isArray(trainerList) ? trainerList : []);
    } catch (error) {
      setLoadError(errorText(error, "Could not load classes"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredClasses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return classes.filter(
      (c) =>
        (statusFilter === "all" || c.status === statusFilter) &&
        (!term ||
          c.name.toLowerCase().includes(term) ||
          (c.trainer?.name ?? "").toLowerCase().includes(term))
    );
  }, [classes, search, statusFilter]);

  // Form submit: error form ko wapas jata hai taake wahan dikhe
  const submitClass = async (payload: ClassPayload) => {
    const id = formTarget && formTarget !== "new" ? formTarget._id : undefined;
    await saveClass(id, payload);
    setFormTarget(null);
    await load(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteClass(deleteTarget._id);
      setClasses((current) => current.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(errorText(error, "Could not delete class"));
    } finally {
      setDeleting(false);
    }
  };

  const openBookings = async (gymClass: GymClass) => {
    setBookingsTarget(gymClass);
    setBookings([]);
    setBookingsError("");
    setBookingsLoading(true);
    try {
      setBookings(await listClassBookings(gymClass._id));
    } catch (error) {
      setBookingsError(errorText(error, "Could not load enrolled members"));
    } finally {
      setBookingsLoading(false);
    }
  };

  return {
    classes, trainers, loading, loadError, load,
    search, setSearch, statusFilter, setStatusFilter, filteredClasses,
    formTarget, setFormTarget, submitClass,
    deleteTarget, setDeleteTarget, deleting, deleteError, setDeleteError, confirmDelete,
    bookingsTarget, setBookingsTarget, bookings, bookingsLoading, bookingsError, openBookings,
  };
}