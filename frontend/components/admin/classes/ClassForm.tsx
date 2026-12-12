"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  CLASS_DAYS,
  classToForm,
  formToPayload,
  initialClassForm,
  validateClassForm,
} from "@/utils/classes/classUtils";
import type {
  ClassFormState,
  ClassTrainer,
  GymClass,
} from "@/types/admin/classes/class.types";

const fieldClass =
  "w-full rounded-xl border border-[#E9DDE0] bg-white px-3.5 py-3 text-sm text-[#352126] outline-none focus:border-[#721D35] focus:ring-2 focus:ring-[#721D35]/10";

export default function ClassForm({
  initial,
  trainers,
  onSubmit,
  onCancel,
}: {
  initial: GymClass | null;
  trainers: ClassTrainer[];
  onSubmit: (payload: ReturnType<typeof formToPayload>) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<ClassFormState>(
    initial ? classToForm(initial) : initialClassForm
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function update<K extends keyof ClassFormState>(key: K, value: ClassFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleDay(day: (typeof CLASS_DAYS)[number]["value"]) {
    update(
      "days",
      form.days.includes(day)
        ? form.days.filter((selected) => selected !== day)
        : [...form.days, day]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateClassForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit(formToPayload(form));
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save the class. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-semibold text-[#541629]">
          Class name
          <input
            required
            maxLength={80}
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            className={fieldClass}
            placeholder="e.g. Morning yoga"
          />
        </label>
        <label className="space-y-2 text-sm font-semibold text-[#541629]">
          Trainer
          <select
            required
            value={form.trainer}
            onChange={(event) => update("trainer", event.target.value)}
            className={fieldClass}
          >
            <option value="">Select a trainer</option>
            {trainers.map((trainer) => (
              <option key={trainer._id} value={trainer._id}>
                {trainer.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block space-y-2 text-sm font-semibold text-[#541629]">
        Description <span className="font-normal text-[#947B80]">(optional)</span>
        <textarea
          rows={3}
          maxLength={500}
          value={form.description}
          onChange={(event) => update("description", event.target.value)}
          className={fieldClass}
          placeholder="Tell members what to expect"
        />
        <span className="block text-right text-xs font-normal text-[#947B80]">
          {form.description.length}/500
        </span>
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-[#541629]">Class days</legend>
        <div className="flex flex-wrap gap-2">
          {CLASS_DAYS.map(({ value, label }) => (
            <label
              key={value}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition ${
                form.days.includes(value)
                  ? "border-[#721D35] bg-[#F3E5E9] text-[#721D35]"
                  : "border-[#E9DDE0] bg-white text-[#866F74]"
              }`}
            >
              <input
                type="checkbox"
                checked={form.days.includes(value)}
                onChange={() => toggleDay(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-2 text-sm font-semibold text-[#541629]">
          Starts
          <input
            required
            type="time"
            value={form.startTime}
            onChange={(event) => update("startTime", event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="space-y-2 text-sm font-semibold text-[#541629]">
          Ends
          <input
            required
            type="time"
            value={form.endTime}
            onChange={(event) => update("endTime", event.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="space-y-2 text-sm font-semibold text-[#541629]">
          Capacity
          <input
            required
            min={1}
            step={1}
            type="number"
            value={form.capacity}
            onChange={(event) => update("capacity", event.target.value)}
            className={fieldClass}
          />
        </label>
      </div>

      <label className="flex items-center gap-3 text-sm font-semibold text-[#541629]">
        <input
          type="checkbox"
          checked={form.status === "active"}
          onChange={(event) => update("status", event.target.checked ? "active" : "inactive")}
          className="h-4 w-4 accent-[#721D35]"
        />
        Class is active and available to members
      </label>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3 border-t border-[#E9DDE0] pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-[#E9DDE0] px-4 py-2.5 text-sm font-semibold text-[#721D35] hover:bg-[#F3E5E9] disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#721D35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#541629] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? "Saving..." : initial ? "Save changes" : "Create class"}
        </button>
      </div>
    </form>
  );
}
