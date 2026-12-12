
import type {
  ClassDay,
  ClassFormState,
  ClassPayload,
  GymClass,
} from "@/types/admin/classes/class.types";

export const MAX_CLASS_DESCRIPTION_LENGTH = 500;

export const CLASS_DAYS: { value: ClassDay; label: string }[] = [
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
  { value: "sunday", label: "Sun" },
];

export const initialClassForm: ClassFormState = {
  name: "",
  description: "",
  trainer: "",
  days: [],
  startTime: "",
  endTime: "",
  capacity: "",
  status: "active",
};

export function classToForm(gymClass: GymClass): ClassFormState {
  return {
    name: gymClass.name,
    description: gymClass.description ?? "",
    trainer: gymClass.trainer?._id ?? "",
    days: gymClass.days,
    startTime: gymClass.startTime,
    endTime: gymClass.endTime,
    capacity: String(gymClass.capacity),
    status: gymClass.status,
  };
}

export function formToPayload(form: ClassFormState): ClassPayload {
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    trainer: form.trainer,
    days: form.days,
    startTime: form.startTime,
    endTime: form.endTime,
    capacity: Number(form.capacity),
    status: form.status,
  };
}

// Error message return karta hai, sab theek ho to null
export function validateClassForm(form: ClassFormState): string | null {
  if (!form.name.trim()) return "Please enter the class name.";
  if (form.name.trim().length > 80) return "Class name must be 80 characters or fewer.";
  if (!form.trainer) return "Please select a trainer.";
  if (form.days.length === 0) return "Select at least one day.";
  if (!form.startTime || !form.endTime) return "Please select start and end time.";
  if (form.startTime >= form.endTime) return "End time must be after start time.";
  if (!/^\d+$/.test(form.capacity) || Number(form.capacity) < 1) {
    return "Capacity must be a whole number of at least 1.";
  }
  if (form.description.length > MAX_CLASS_DESCRIPTION_LENGTH) {
    return `Description must be ${MAX_CLASS_DESCRIPTION_LENGTH} characters or fewer.`;
  }
  return null;
}

// "18:30" -> "6:30 PM"
export function formatClassTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatClassDays(days: ClassDay[]): string {
  return CLASS_DAYS.filter((d) => days.includes(d.value))
    .map((d) => d.label)
    .join(", ");
}

export const seatsLeft = (c: GymClass) => Math.max(c.capacity - c.enrolledCount, 0);
export const isClassFull = (c: GymClass) => c.enrolledCount >= c.capacity;