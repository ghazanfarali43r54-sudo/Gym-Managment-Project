"use client";

import { useRef } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Search, Plus, Pencil, Trash2, X, Check, Dumbbell, Users, Snowflake,
  Loader2, AlertCircle, RefreshCw, ChevronLeft, ChevronRight,
} from "lucide-react";
import { useMembershipPlans } from "@/hooks/membershiphooks/useMembershipPlans";
import type { Feature } from "@/types/admin/memberships/membership.types";
import { featureIdOf, formatMembershipDuration, formatMembershipPrice, toFeatureArray } from "@/utils/memberships/membershipUtils";

export default function MembershipPageContent() {
  const router = useRouter();
  const sliderRef = useRef<HTMLDivElement>(null);
  const { plans, allFeatures, featuresError, loading, loadError, loadPlans, search, setSearch, statusFilter, setStatusFilter, filteredPlans, deleteTarget, setDeleteTarget, deleting, deleteError, setDeleteError, confirmDelete, subscribersLoading, subscribersError, subscriberSearch, setSubscriberSearch, subscriberPlanFilter, setSubscriberPlanFilter, visibleSubscribers } = useMembershipPlans();
  const activeCount = plans.filter((plan) => plan.status === "active").length;
  const inactiveCount = plans.length - activeCount;
  function scrollSlider(direction: "left" | "right") {
    sliderRef.current?.scrollBy({ left: direction === "left" ? -340 : 340, behavior: "smooth" });
  }
  function featureName(feature: string | Feature): string | null {
    if (typeof feature !== "string") return feature.name;
    return allFeatures.find((item) => item._id === feature)?.name ?? null;
  }

  /* ================= UI ================= */

  return (
    <AdminShell>
      <main className="min-h-screen bg-[#f9f3ea] p-4 text-[#352126] sm:p-6 lg:p-6">
        <div className="mx-auto max-w-[1600px] space-y-5">

          {/* HEADER */}

          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[#541629] sm:text-4xl">
                Membership Plans
              </h1>

              <p className="mt-2 text-sm text-[#866F74] sm:text-base">
                Create and manage the plans your gym offers.
              </p>
            </div>

            <button
              onClick={() =>
                router.push("/admin/membership/add")
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#721D35] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#541629]"
            >
              <Plus size={18} />
              Add plan
            </button>
          </header>

          {/* SUMMARY */}

          <section className="grid grid-cols-3 gap-4">
            <Summary
              label="Total plans"
              value={plans.length}
            />

            <Summary
              label="Active"
              value={activeCount}
            />

            <Summary
              label="Inactive"
              value={inactiveCount}
            />
          </section>

          {/* FILTERS */}

          <section className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-[300px]">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A18B90]"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search plans"
                className="w-full rounded-xl border border-[#E9DDE0] bg-white py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#AD999E] focus:border-[#721D35] focus:ring-2 focus:ring-[#721D35]/10"
              />
            </div>

            <div className="inline-flex rounded-xl border border-[#E9DDE0] bg-white p-1">
              {(["all", "active", "inactive"] as const).map(
                (s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${
                      statusFilter === s
                        ? "bg-[#721D35] text-white"
                        : "text-[#866F74] hover:bg-[#F3E5E9]"
                    }`}
                  >
                    {s}
                  </button>
                )
              )}
            </div>
          </section>

          {/* CONTENT */}

          {featuresError && (
            <p role="alert" className="mb-4 text-sm text-red-600">
              Could not load feature names: {featuresError}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E9DDE0] bg-white py-20 text-[#866F74]">
              <Loader2
                className="animate-spin"
                size={20}
              />
              Loading plans
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-100 bg-white py-16 text-center">
              <AlertCircle
                className="text-red-500"
                size={32}
              />

              <p className="font-semibold text-[#541629]">
                Plans could not be loaded
              </p>

              <p className="max-w-md text-sm text-[#866F74]">
                {loadError}
              </p>

              <button
                onClick={loadPlans}
                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#721D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#541629]"
              >
                <RefreshCw size={16} />
                Try again
              </button>
            </div>
          ) : filteredPlans.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E9DDE0] bg-white py-16 text-center">
              <p className="font-semibold text-[#541629]">
                {plans.length === 0
                  ? "No plans yet"
                  : "No plans match your search"}
              </p>

              <p className="text-sm text-[#947B80]">
                {plans.length === 0
                  ? "Add your first membership plan to get started."
                  : "Try a different search or status filter."}
              </p>

              {plans.length === 0 && (
                <button
                  onClick={() =>
                    router.push("/admin/membership/add")
                  }
                  className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#721D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#541629]"
                >
                  <Plus size={16} />
                  Add plan
                </button>
              )}
            </div>
          ) : (
            <div className="relative">

              {/* LEFT SCROLL */}

              <button
                onClick={() => scrollSlider("left")}
                aria-label="Scroll plans left"
                className="absolute -left-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#E9DDE0] bg-white text-[#721D35] shadow-md transition hover:bg-[#F3E5E9] md:flex"
              >
                <ChevronLeft size={22} />
              </button>

              {/* RIGHT SCROLL */}

              <button
                onClick={() => scrollSlider("right")}
                aria-label="Scroll plans right"
                className="absolute -right-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#E9DDE0] bg-white text-[#721D35] shadow-md transition hover:bg-[#F3E5E9] md:flex"
              >
                <ChevronRight size={22} />
              </button>

              {/* PLAN SLIDER */}

              <div
                ref={sliderRef}
                className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-4 pt-1"
              >
                {filteredPlans.map((plan) => {
                  const planFeatures = toFeatureArray(
                    plan.features
                  )
                    .map((f) => ({
                      id: featureIdOf(f),
                      name: featureName(f),
                    }))
                    .filter(
                      (
                        f
                      ): f is {
                        id: string;
                        name: string;
                      } => !!f.name
                    );

                  return (
                    <article
                      key={plan._id}
                      className={`flex w-[300px] shrink-0 snap-start flex-col rounded-2xl border border-[#E9DDE0] bg-white p-5 shadow-sm sm:w-[320px] ${
                        plan.status === "inactive"
                          ? "opacity-75"
                          : ""
                      }`}
                    >

                      {/* PLAN HEADER */}

                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-xl font-bold text-[#541629]">
                          {plan.name}
                        </h3>

                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                            plan.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {plan.status}
                        </span>
                      </div>

                      {/* DESCRIPTION */}

                      {plan.description && (
                        <p className="mt-1 text-sm text-[#947B80]">
                          {plan.description}
                        </p>
                      )}

                      {/* PRICE */}

                      <p className="mt-5 text-3xl font-bold tracking-tight text-[#541629]">
                        {formatMembershipPrice(plan.price)}
                      </p>

                      <p className="mt-1 text-sm text-[#947B80]">
                        for {formatMembershipDuration(plan.duration)}
                      </p>

                      <div className="my-5 h-px bg-[#F0E5E5]" />

                      {/* FEATURES */}

                      <ul className="flex-1 space-y-3">
                        {planFeatures.map((feature) => (
                          <li
                            key={feature.id}
                            className="flex items-start gap-2 text-sm text-[#735C62]"
                          >
                            <Check
                              size={17}
                              className="mt-0.5 shrink-0 text-[#721D35]"
                            />

                            <span>{feature.name}</span>
                          </li>
                        ))}

                        {/* PERSONAL TRAINING */}

                        <li className="flex items-start gap-2 text-sm text-[#735C62]">
                          <Dumbbell
                            size={17}
                            className="mt-0.5 shrink-0 text-[#721D35]"
                          />

                          <span>
                            {plan.limits
                              ?.personalTrainingSessions ?? 0}{" "}
                            personal training sessions
                          </span>
                        </li>

                        {/* GROUP CLASSES */}

                        <li className="flex items-start gap-2 text-sm text-[#735C62]">
                          <Users
                            size={17}
                            className="mt-0.5 shrink-0 text-[#721D35]"
                          />

                          <span>
                            {plan.limits?.groupClassesPerMonth ??
                              0}{" "}
                            group classes per month
                          </span>
                        </li>

                        {/* FREEZE */}

                        <li className="flex items-start gap-2 text-sm text-[#735C62]">
                          <Snowflake
                            size={17}
                            className="mt-0.5 shrink-0 text-[#721D35]"
                          />

                          <span>
                            {plan.freezeAllowed
                              ? `Freeze allowed, up to ${plan.maxFreezeDays} days`
                              : "Freeze not allowed"}
                          </span>
                        </li>
                      </ul>

                      {/* ACTIONS */}

                      <div className="mt-6 flex gap-2">
                        <button
                          onClick={() =>
                            router.push(
                              `/admin/membership/edit/${plan._id}`
                            )
                          }
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#721D35] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#541629]"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          title="Delete plan"
                          aria-label={`Delete ${plan.name}`}
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(plan);
                          }}
                          className="rounded-xl border border-red-100 px-3 text-red-600 transition hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                    </article>
                  );
                })}
              </div>
            </div>
          )}

        {!loading && !loadError && plans.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[#E9DDE0] bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-[#541629]">Subscribers</h2>
                <p className="mt-1 text-sm text-[#866F74]">
                  Members grouped by the membership plan they selected.
                </p>
              </div>
            </div>

            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              <label className="relative block">
                <span className="sr-only">Search subscribers</span>
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A18B90]" />
                <input
                  value={subscriberSearch}
                  onChange={(event) => setSubscriberSearch(event.target.value)}
                  placeholder="Search by name, email, or phone"
                  className="w-full rounded-xl border border-[#E9DDE0] bg-white py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#AD999E] focus:border-[#721D35] focus:ring-2 focus:ring-[#721D35]/10"
                />
              </label>
              <label className="block">
                <span className="sr-only">Filter subscribers by membership plan</span>
                <select
                  value={subscriberPlanFilter}
                  onChange={(event) => setSubscriberPlanFilter(event.target.value)}
                  className="w-full rounded-xl border border-[#E9DDE0] bg-white px-4 py-3 text-sm text-[#541629] outline-none focus:border-[#721D35] focus:ring-2 focus:ring-[#721D35]/10"
                >
                  <option value="all">All membership plans</option>
                  {plans.map((plan) => <option key={plan._id} value={plan._id}>{plan.name}</option>)}
                </select>
              </label>
            </div>

            {subscribersLoading ? (
              <p className="py-6 text-sm text-[#947B80]">Loading subscribers...</p>
            ) : subscribersError ? (
              <p role="alert" className="py-6 text-sm text-red-600">{subscribersError}</p>
            ) : visibleSubscribers.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#947B80]">
                No subscribers match your search and plan filter.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#E9DDE0]">
                <div className="min-w-[850px]">
                  <div className="grid grid-cols-[1.5fr_1.7fr_1fr_0.8fr_1.2fr] gap-4 bg-[#FCFAF8] px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[#866F74]">
                    <span>Subscriber</span>
                    <span>Email</span>
                    <span>Contact</span>
                    <span>Status</span>
                    <span>Membership plan</span>
                  </div>
                  <div className="divide-y divide-[#F0E5E5]">
                    {visibleSubscribers.map((subscriber) => (
                      <div key={`${subscriber.id}-${subscriber.planName}`} className="grid grid-cols-[1.5fr_1.7fr_1fr_0.8fr_1.2fr] items-center gap-4 px-5 py-4 transition hover:bg-[#FCFAF8]">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F3E5E9] text-sm font-bold text-[#721D35]">
                            {subscriber.photo ? (
                              <Image
                                src={subscriber.photo}
                                alt={`${subscriber.name} profile`}
                                width={44}
                                height={44}
                                unoptimized
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              subscriber.name.trim().charAt(0).toUpperCase() || "?"
                            )}
                          </div>
                          <span className="truncate font-semibold text-[#541629]">{subscriber.name}</span>
                        </div>
                        <span className="truncate text-sm text-[#735C62]">{subscriber.email}</span>
                        <span className="text-sm text-[#735C62]">{subscriber.phone || "—"}</span>
                        <span>
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${subscriber.status === "active" ? "bg-emerald-50 text-emerald-700" : subscriber.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-stone-100 text-stone-600"}`}>
                            {subscriber.status}
                          </span>
                        </span>
                        <span className="truncate text-sm font-medium text-[#721D35]">{subscriber.planName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
        </div>

        {/* DELETE CONFIRMATION */}

        {deleteTarget && (
          <Modal
            title="Delete plan"
            onClose={() =>
              !deleting && setDeleteTarget(null)
            }
          >
            <p className="text-sm text-[#735C62]">
              Delete{" "}
              <span className="font-semibold text-[#541629]">
                {deleteTarget.name}
              </span>
              ? This cannot be undone.
            </p>

            {deleteError && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0"
                />
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-[#E9DDE0] px-4 py-3 text-sm font-semibold text-[#721D35] hover:bg-[#F3E5E9] disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                )}
                Delete plan
              </button>
            </div>
          </Modal>
        )}
      </main>
    </AdminShell>
  );
}

/* ================= SUMMARY COMPONENT ================= */

function Summary({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-[#E9DDE0] bg-white p-5 shadow-sm">
      <p className="text-sm text-[#947B80]">
        {label}
      </p>

      <p className="mt-1 text-2xl font-bold text-[#541629]">
        {value}
      </p>
    </div>
  );
}

/* ================= MODAL COMPONENT ================= */

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#291018]/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E9DDE0] bg-[#FDFBFA] p-6 shadow-2xl">

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#541629]">
            {title}
          </h2>

          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-[#721D35] hover:bg-[#F3E5E9]"
          >
            <X size={20} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
