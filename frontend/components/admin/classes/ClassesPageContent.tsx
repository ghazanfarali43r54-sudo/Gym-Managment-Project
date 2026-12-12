"use client";

import AdminShell from "@/components/admin/AdminShell";
import ClassForm from "@/components/admin/classes/ClassForm";
import {
  AlertCircle, CalendarDays, Clock, Loader2, Pencil, Plus,
  RefreshCw, Search, Trash2, UserRound, Users, X,
} from "lucide-react";
import { useClasses } from "@/hooks/classhooks/useClasses";
import { formatClassDays, formatClassTime, isClassFull } from "@/utils/classes/classUtils";

export default function ClassesPageContent() {
  const {
    classes, trainers, loading, loadError, load,
    search, setSearch, statusFilter, setStatusFilter, filteredClasses,
    formTarget, setFormTarget, submitClass,
    deleteTarget, setDeleteTarget, deleting, deleteError, setDeleteError, confirmDelete,
    bookingsTarget, setBookingsTarget, bookings, bookingsLoading, bookingsError, openBookings,
  } = useClasses();

  const activeCount = classes.filter((c) => c.status === "active").length;
  const fullCount = classes.filter(isClassFull).length;

  return (
    <AdminShell>
      <main className="min-h-screen bg-[#f9f3ea] p-4 text-[#352126] sm:p-6">
        <div className="mx-auto max-w-[1600px] space-y-5">
          {/* HEADER */}
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[#541629] sm:text-4xl">Classes</h1>
              <p className="mt-2 text-sm text-[#866F74] sm:text-base">
                Create group classes and see who has enrolled.
              </p>
            </div>
            <button
              onClick={() => setFormTarget("new")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#721D35] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#541629]"
            >
              <Plus size={18} />
              Add class
            </button>
          </header>

          {/* SUMMARY */}
          <section className="grid grid-cols-3 gap-4">
            <Summary label="Total classes" value={classes.length} />
            <Summary label="Active" value={activeCount} />
            <Summary label="Full" value={fullCount} />
          </section>

          {/* FILTERS */}
          <section className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-[300px]">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A18B90]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search class or trainer"
                className="w-full rounded-xl border border-[#E9DDE0] bg-white py-3 pl-10 pr-4 text-sm outline-none placeholder:text-[#AD999E] focus:border-[#721D35] focus:ring-2 focus:ring-[#721D35]/10"
              />
            </div>
            <div className="inline-flex rounded-xl border border-[#E9DDE0] bg-white p-1">
              {(["all", "active", "inactive"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${
                    statusFilter === s ? "bg-[#721D35] text-white" : "text-[#866F74] hover:bg-[#F3E5E9]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </section>

          {/* CONTENT */}
          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E9DDE0] bg-white py-20 text-[#866F74]">
              <Loader2 className="animate-spin" size={20} />
              Loading classes
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-100 bg-white py-16 text-center">
              <AlertCircle className="text-red-500" size={32} />
              <p className="font-semibold text-[#541629]">Classes could not be loaded</p>
              <p className="max-w-md text-sm text-[#866F74]">{loadError}</p>
              <button
                onClick={() => load()}
                className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#721D35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#541629]"
              >
                <RefreshCw size={16} />
                Try again
              </button>
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E9DDE0] bg-white py-16 text-center">
              <p className="font-semibold text-[#541629]">
                {classes.length === 0 ? "No classes yet" : "No classes match your search"}
              </p>
              <p className="text-sm text-[#947B80]">
                {classes.length === 0 ? "Add your first class to get started." : "Try a different search or status filter."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredClasses.map((c) => {
                const percent = Math.min(Math.round((c.enrolledCount / c.capacity) * 100), 100);
                const full = isClassFull(c);
                return (
                  <article
                    key={c._id}
                    className={`flex flex-col rounded-2xl border border-[#E9DDE0] bg-white p-5 shadow-sm ${
                      c.status === "inactive" ? "opacity-75" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold text-[#541629]">{c.name}</h3>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          c.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    {c.description && <p className="mt-1 line-clamp-2 text-sm text-[#947B80]">{c.description}</p>}

                    <ul className="mt-4 space-y-2.5 text-sm text-[#735C62]">
                      <li className="flex items-center gap-2">
                        <UserRound size={16} className="text-[#721D35]" />
                        {c.trainer?.name ?? "No trainer"}
                      </li>
                      <li className="flex items-center gap-2">
                        <CalendarDays size={16} className="text-[#721D35]" />
                        {formatClassDays(c.days)}
                      </li>
                      <li className="flex items-center gap-2">
                        <Clock size={16} className="text-[#721D35]" />
                        {formatClassTime(c.startTime)} – {formatClassTime(c.endTime)}
                      </li>
                    </ul>

                    <div className="mt-5">
                      <div className="mb-1.5 flex justify-between text-xs font-semibold text-[#866F74]">
                        <span>
                          {c.enrolledCount} / {c.capacity} enrolled
                        </span>
                        {full && <span className="text-red-600">Full</span>}
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#F3E5E9]">
                        <div
                          className={`h-full rounded-full ${full ? "bg-red-500" : "bg-[#721D35]"}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex gap-2">
                      <button
                        onClick={() => openBookings(c)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E9DDE0] px-4 py-3 text-sm font-semibold text-[#721D35] hover:bg-[#F3E5E9]"
                      >
                        <Users size={15} />
                        Members
                      </button>
                      <button
                        onClick={() => setFormTarget(c)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#721D35] px-4 py-3 text-sm font-semibold text-white hover:bg-[#541629]"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>
                      <button
                        title="Delete class"
                        aria-label={`Delete ${c.name}`}
                        onClick={() => {
                          setDeleteError("");
                          setDeleteTarget(c);
                        }}
                        className="rounded-xl border border-red-100 px-3 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* ADD / EDIT */}
        {formTarget && (
          <Modal
            title={formTarget === "new" ? "Add class" : "Edit class"}
            onClose={() => setFormTarget(null)}
            wide
          >
            <ClassForm
              initial={formTarget === "new" ? null : formTarget}
              trainers={trainers}
              onSubmit={submitClass}
              onCancel={() => setFormTarget(null)}
            />
          </Modal>
        )}

        {/* ENROLLED MEMBERS */}
        {bookingsTarget && (
          <Modal title={`${bookingsTarget.name}: enrolled members`} onClose={() => setBookingsTarget(null)}>
            {bookingsLoading ? (
              <p className="py-6 text-center text-sm text-[#947B80]">Loading...</p>
            ) : bookingsError ? (
              <p role="alert" className="text-sm text-red-600">{bookingsError}</p>
            ) : bookings.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#947B80]">No members enrolled yet.</p>
            ) : (
              <ul className="divide-y divide-[#F0E5E5]">
                {bookings.map((b) => (
                  <li key={b._id} className="flex items-center gap-3 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3E5E9] text-sm font-bold text-[#721D35]">
                      {b.member.name.trim().charAt(0).toUpperCase() || "?"}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-[#541629]">{b.member.name}</span>
                      <span className="block truncate text-xs text-[#866F74]">{b.member.email}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Modal>
        )}

        {/* DELETE */}
        {deleteTarget && (
          <Modal title="Delete class" onClose={() => !deleting && setDeleteTarget(null)}>
            <p className="text-sm text-[#735C62]">
              Delete <span className="font-semibold text-[#541629]">{deleteTarget.name}</span>? This cannot be undone.
            </p>

            {deleteError && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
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
                {deleting && <Loader2 size={16} className="animate-spin" />}
                Delete class
              </button>
            </div>
          </Modal>
        )}
      </main>
    </AdminShell>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#E9DDE0] bg-white p-5 shadow-sm">
      <p className="text-sm text-[#947B80]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[#541629]">{value}</p>
    </div>
  );
}

function Modal({
  title, onClose, children, wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#291018]/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-[#E9DDE0] bg-[#FDFBFA] p-6 shadow-2xl ${
          wide ? "max-w-2xl" : "max-w-md"
        }`}
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#541629]">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-[#721D35] hover:bg-[#F3E5E9]">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}