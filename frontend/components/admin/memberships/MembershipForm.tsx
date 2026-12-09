"use client";

import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { Loader2, Save, AlertCircle } from "lucide-react";
import { useMembershipForm } from "@/hooks/membershiphooks/useMembershipForm";
import type { DurationUnit } from "@/types/admin/memberships/membership.types";

type MembershipFormProps = {
  planId?: string;
};

export default function MembershipForm({ planId = "" }: MembershipFormProps) {
  const router = useRouter();
  const { isEdit, form, features, loading, saving, error, featureError, setError, updateField, toggleFeature, handleSubmit } = useMembershipForm(planId);

  return (
    <AdminShell>
      <main className="min-h-screen bg-[#f8f0f0] p-4 text-[#352126] sm:p-6 lg:p-8">
        <div className="mx-auto max-w-9xl space-y-6">

          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#541629]">
                {isEdit ? "Edit Membership Plan" : "Add Membership Plan"}
              </h1>

              <p className="mt-2 text-sm text-[#866F74]">
                {isEdit
                  ? "Update your membership plan details."
                  : "Create a new membership plan for your gym."}
              </p>
            </div>

          </header>

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E9DDE0] bg-white py-20 text-[#866F74]">
              <Loader2 className="animate-spin" size={22} />
              Loading form...
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-6 rounded-2xl border border-[#E9DDE0] bg-white p-5 shadow-sm sm:p-8"
            >
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={19} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <section className="space-y-5">
                <h2 className="text-lg font-bold text-[#541629]">
                  Basic Information
                </h2>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Plan Name *
                  </label>

                  <input
                    required
                    maxLength={80}
                    autoComplete="off"
                    aria-describedby="plan-name-help"
                    value={form.name}
                    onChange={(e) =>
                      updateField("name", e.target.value)
                    }
                    placeholder="e.g. Monthly Premium"
                    className="w-full rounded-xl border border-[#E9DDE0] px-4 py-3 outline-none focus:border-[#721D35]"
                  />
                  <p id="plan-name-help" className="mt-1 text-xs text-[#866F74]">
                    Use letters, spaces, and basic punctuation. Numbers are not allowed.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Description
                  </label>

                  <textarea
                    rows={4}
                    maxLength={500}
                    aria-describedby="plan-description-help"
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Describe what this membership plan includes..."
                    className="w-full resize-y rounded-xl border border-[#E9DDE0] px-4 py-3 outline-none focus:border-[#721D35]"
                  />
                  <p id="plan-description-help" className="mt-1 text-xs text-[#866F74]">
                    Up to 500 characters.
                  </p>
                </div>
              </section>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Price (Rs.) *
                  </label>

                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    onKeyDown={(e) => {
                      if (["e", "E", "+", "-"].includes(e.key)) e.preventDefault();
                    }}
                    value={form.price}
                    onChange={(e) =>
                      updateField("price", e.target.value)
                    }
                    placeholder="5000"
                    className="w-full rounded-xl border border-[#E9DDE0] px-4 py-3 outline-none focus:border-[#721D35]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Duration *
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      onKeyDown={(e) => {
                        if (["e", "E", ".", ",", "+", "-"].includes(e.key)) e.preventDefault();
                      }}
                      value={form.durationValue}
                      onChange={(e) =>
                        updateField("durationValue", e.target.value)
                      }
                      className="min-w-0 rounded-xl border border-[#E9DDE0] px-4 py-3 outline-none focus:border-[#721D35]"
                    />

                    <select
                      value={form.durationUnit}
                      onChange={(e) =>
                        updateField(
                          "durationUnit",
                          e.target.value as DurationUnit
                        )
                      }
                      className="min-w-0 rounded-xl border border-[#E9DDE0] px-3 py-3 outline-none focus:border-[#721D35]"
                    >
                      <option value="day">Days</option>
                      <option value="week">Weeks</option>
                      <option value="month">Months</option>
                    </select>
                  </div>
                </div>
              </div>

              <section className="space-y-3">
                <div>
                  <h2 className="text-lg font-bold text-[#541629]">
                    Plan Features
                  </h2>
                  <p className="mt-1 text-sm text-[#866F74]">
                    Select the features included in this membership.
                  </p>
                </div>

                {featureError && (
                  <p className="text-sm text-red-600">
                    {featureError}
                  </p>
                )}

                {features.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E9DDE0] bg-[#FCFAF8] p-5 text-sm text-[#866F74]">
                    No active features found. You can still save this plan.
                  </div>
                ) : (
                  <div className="grid max-h-72 gap-3 overflow-y-auto overscroll-contain rounded-xl border border-[#E9DDE0] bg-[#FCFAF8] p-3 sm:grid-cols-2">
                    {features.map((feature) => {
                      const checked = form.features.includes(feature._id);

                      return (
                        <label
                          key={feature._id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                            checked
                              ? "border-[#721D35] bg-[#F9EFF2]"
                              : "border-[#E9DDE0] hover:bg-[#FCFAF8]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFeature(feature._id)}
                            className="mt-1 h-4 w-4 accent-[#721D35]"
                          />

                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-[#541629]">
                              {feature.name}
                            </span>

                            {feature.description && (
                              <span className="mt-1 block text-xs text-[#866F74]">
                                {feature.description}
                              </span>
                            )}

                            {feature.category && (
                              <span className="mt-2 inline-block text-xs capitalize text-[#947B80]">
                                {feature.category}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>

              <section>
                <label className="mb-2 block text-sm font-semibold">
                  Plan Status
                </label>

                <select
                  value={form.status}
                  onChange={(e) =>
                    updateField(
                      "status",
                      e.target.value as "active" | "inactive"
                    )
                  }
                  className="w-full rounded-xl border border-[#E9DDE0] px-4 py-3 outline-none focus:border-[#721D35] sm:max-w-xs"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </section>

              <div className="flex flex-col-reverse gap-3 border-t border-[#F0E7E9] pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => router.push("/admin/membership")}
                  disabled={saving}
                  className="rounded-xl border border-[#E9DDE0] px-6 py-3 text-sm font-semibold text-[#721D35] hover:bg-[#F3E5E9] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#721D35] px-7 py-3 text-sm font-semibold text-white hover:bg-[#541629] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      {isEdit ? "Update Plan" : "Save Plan"}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </AdminShell>
  );
}
