export type ClassDay =
  | "monday" | "tuesday" | "wednesday" | "thursday"
  | "friday" | "saturday" | "sunday";

export type ClassStatus = "active" | "inactive";
export type ClassStatusFilter = "all" | ClassStatus;

export type ClassTrainer = {
  _id: string;
  name: string;
  email?: string;
  photo?: string;
};

export type GymClass = {
  _id: string;
  name: string;
  description?: string;
  trainer: ClassTrainer | null;
  days: ClassDay[];
  startTime: string; // "HH:mm"
  endTime: string;
  capacity: number;
  enrolledCount: number;
  status: ClassStatus;
  isEnrolled?: boolean; // sirf member ke liye aata hai
};

export type ClassFormState = {
  name: string;
  description: string;
  trainer: string;
  days: ClassDay[];
  startTime: string;
  endTime: string;
  capacity: string;
  status: ClassStatus;
};

export type ClassPayload = {
  name: string;
  description: string;
  trainer: string;
  days: ClassDay[];
  startTime: string;
  endTime: string;
  capacity: number;
  status: ClassStatus;
};

export type ClassBookingMember = {
  _id: string;
  createdAt: string;
  member: { _id: string; name: string; email: string; phone?: string; photo?: string };
};