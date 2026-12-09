"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMembershipPlan, listMembershipFeatures, saveMembershipPlan } from "@/features/memberships/membershipApi";
import type { Feature, MembershipFormState } from "@/types/admin/memberships/membership.types";
import { getMembershipFeatureIds, hasValidMembershipTextContent, initialMembershipForm, isValidMembershipPlanName, MAX_MEMBERSHIP_DESCRIPTION_LENGTH } from "@/utils/memberships/membershipUtils";

export function useMembershipForm(planId = "") {
  const router = useRouter();
  const isEdit = Boolean(planId);
  const [form, setForm] = useState<MembershipFormState>(initialMembershipForm);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [featureError, setFeatureError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError(""); setFeatureError("");
      try {
        const featureList = await listMembershipFeatures();
        if (!active) return;
        setFeatures(featureList.filter((feature) => feature.status !== "inactive"));
        if (isEdit) {
          const plan = await getMembershipPlan(planId);
          if (!active) return;
          setForm({
            name: plan.name ?? "", description: plan.description ?? "", price: String(plan.price ?? ""),
            durationValue: String(plan.duration?.value ?? 1), durationUnit: (plan.duration?.unit ?? "month") as MembershipFormState["durationUnit"],
            features: getMembershipFeatureIds(plan.features), status: plan.status ?? "active",
          });
        } else setForm(initialMembershipForm);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load membership form.");
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [isEdit, planId]);

  function updateField<K extends keyof MembershipFormState>(field: K, value: MembershipFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function toggleFeature(featureId: string) {
    setForm((current) => ({ ...current, features: current.features.includes(featureId) ? current.features.filter((id) => id !== featureId) : [...current.features, featureId] }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const price = Number(form.price); const durationValue = Number(form.durationValue);
    if (!form.name.trim()) return setError("Please enter the membership plan name.");
    if (!isValidMembershipPlanName(form.name)) return setError("Plan name must be 1–80 characters and use letters, spaces, or basic punctuation only (no numbers).");
    if (form.description.length > MAX_MEMBERSHIP_DESCRIPTION_LENGTH || !hasValidMembershipTextContent(form.description)) return setError("Description must be 500 characters or fewer and cannot contain control characters.");
    if (!/^\d+(?:\.\d{1,2})?$/.test(form.price) || !Number.isFinite(price) || price < 0) return setError("Price must be a non-negative amount with no more than two decimal places.");
    if (!/^\d+$/.test(form.durationValue) || !Number.isSafeInteger(durationValue) || durationValue < 1) return setError("Duration must be a positive whole number.");
    const payload = {
      name: form.name.trim(), description: form.description.trim(), price,
      duration: { value: durationValue, unit: form.durationUnit }, features: form.features, status: form.status,
    };
    setSaving(true);
    try { await saveMembershipPlan(planId || undefined, payload); router.push("/admin/membership"); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save membership plan."); }
    finally { setSaving(false); }
  }

  return { isEdit, form, features, loading, saving, error, featureError, setError, updateField, toggleFeature, handleSubmit };
}
