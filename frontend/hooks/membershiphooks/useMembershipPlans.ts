"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { deleteMembershipPlan, listMembershipFeatures, listMembershipPlans, listMembershipSubscribers } from "@/features/memberships/membershipApi";
import type { Feature, MembershipPlan, MembershipStatusFilter, MembershipSubscriber } from "@/types/admin/memberships/membership.types";

export function useMembershipPlans() {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [allFeatures, setAllFeatures] = useState<Feature[]>([]);
  const [subscribersByPlan, setSubscribersByPlan] = useState<Record<string, MembershipSubscriber[]>>({});
  const [subscribersLoading, setSubscribersLoading] = useState(true);
  const [subscribersError, setSubscribersError] = useState("");
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [subscriberPlanFilter, setSubscriberPlanFilter] = useState("all");
  const [featuresError, setFeaturesError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<MembershipStatusFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<MembershipPlan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadFeatures = useCallback(async () => {
    setFeaturesError("");
    try { setAllFeatures(await listMembershipFeatures()); }
    catch (error) { setFeaturesError(error instanceof Error ? error.message : "Could not load features"); }
  }, []);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try { setPlans(await listMembershipPlans()); }
    catch (error) { setLoadError(error instanceof Error ? error.message : "Could not load plans"); }
    finally { setLoading(false); }
  }, []);

  const loadSubscribers = useCallback(async () => {
    setSubscribersLoading(true);
    setSubscribersError("");
    try { setSubscribersByPlan(await listMembershipSubscribers()); }
    catch (error) { setSubscribersError(error instanceof Error ? error.message : "Could not load subscribers"); }
    finally { setSubscribersLoading(false); }
  }, []);

  useEffect(() => { void loadFeatures(); void loadPlans(); void loadSubscribers(); }, [loadFeatures, loadPlans, loadSubscribers]);

  const filteredPlans = useMemo(() => {
    const term = search.trim().toLowerCase();
    return plans.filter((plan) =>
      (statusFilter === "all" || plan.status === statusFilter) &&
      (!term || plan.name.toLowerCase().includes(term) || (plan.description ?? "").toLowerCase().includes(term))
    );
  }, [plans, search, statusFilter]);

  const filteredSubscribersByPlan = useMemo(() => {
    const term = subscriberSearch.trim().toLowerCase();
    return Object.fromEntries(plans.map((plan) => [
      plan._id,
      (subscribersByPlan[plan._id] ?? []).filter((subscriber) =>
        !term || [subscriber.name, subscriber.email, subscriber.phone]
          .some((value) => value.toLowerCase().includes(term))
      ),
    ]));
  }, [plans, subscriberSearch, subscribersByPlan]);

  const visibleSubscriberPlans = useMemo(() => plans.filter((plan) =>
    (subscriberPlanFilter === "all" || plan._id === subscriberPlanFilter) &&
    (!subscriberSearch.trim() || (filteredSubscribersByPlan[plan._id]?.length ?? 0) > 0)
  ), [plans, subscriberPlanFilter, subscriberSearch, filteredSubscribersByPlan]);

  const visibleSubscribers = useMemo(() => visibleSubscriberPlans.flatMap((plan) =>
    (filteredSubscribersByPlan[plan._id] ?? []).map((subscriber) => ({
      ...subscriber,
      planName: plan.name,
    }))
  ), [visibleSubscriberPlans, filteredSubscribersByPlan]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true); setDeleteError("");
    try {
      await deleteMembershipPlan(deleteTarget._id);
      setPlans((current) => current.filter((plan) => plan._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (error) { setDeleteError(error instanceof Error ? error.message : "Could not delete plan"); }
    finally { setDeleting(false); }
  };

  return {
    plans, allFeatures, featuresError, loading, loadError, loadPlans,
    subscribersByPlan, subscribersLoading, subscribersError,
    subscriberSearch, setSubscriberSearch, subscriberPlanFilter, setSubscriberPlanFilter,
    filteredSubscribersByPlan, visibleSubscriberPlans,
    visibleSubscribers,
    search, setSearch, statusFilter, setStatusFilter, filteredPlans,
    deleteTarget, setDeleteTarget, deleting, deleteError, setDeleteError, confirmDelete,
  };
}
