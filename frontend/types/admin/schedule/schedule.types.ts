import type { GymClass } from "@/types/admin/classes/class.types";

export type ScheduleDay =
  | "monday" | "tuesday" | "wednesday" | "thursday"
  | "friday" | "saturday" | "sunday";

export type ScheduleByDay = Record<ScheduleDay, GymClass[]>;

export type ScheduleConflict = {
  trainerName: string;
  day: ScheduleDay;
  first: GymClass;
  second: GymClass;
};