import type { GymClass } from "@/types/admin/classes/class.types";
import type {
  ScheduleByDay,
  ScheduleConflict,
  ScheduleDay,
} from "@/types/admin/schedule/schedule.types";

export const WEEK_DAYS: ScheduleDay[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const dayLabel = (day: ScheduleDay) =>
  day.charAt(0).toUpperCase() + day.slice(1);

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

// "18:00" -> "6:00 PM"
export const formatTime = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const dayKeyFromDate = (date: Date): ScheduleDay =>
  WEEK_DAYS[(date.getDay() + 6) % 7]; // JS: Sunday = 0

export const minutesOfDay = (date: Date) =>
  date.getHours() * 60 + date.getMinutes();

export function groupByDay(classes: GymClass[]): ScheduleByDay {
  const result = Object.fromEntries(
    WEEK_DAYS.map((d) => [d, [] as GymClass[]])
  ) as ScheduleByDay;
  for (const gymClass of classes) {
    for (const day of gymClass.days as string[]) {
      if (day in result) result[day as ScheduleDay].push(gymClass);
    }
  }
  for (const day of WEEK_DAYS) {
    result[day].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  }
  return result;
}

// Same trainer ki do classes same din overlap karein to conflict
export function findConflicts(byDay: ScheduleByDay): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  for (const day of WEEK_DAYS) {
    const list = byDay[day];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const sameTrainer = a.trainer?._id && a.trainer._id === b.trainer?._id;
        const overlap =
          toMinutes(a.startTime) < toMinutes(b.endTime) &&
          toMinutes(b.startTime) < toMinutes(a.endTime);
        if (sameTrainer && overlap) {
          conflicts.push({
            trainerName: a.trainer?.name ?? "Trainer",
            day,
            first: a,
            second: b,
          });
        }
      }
    }
  }
  return conflicts;
}
