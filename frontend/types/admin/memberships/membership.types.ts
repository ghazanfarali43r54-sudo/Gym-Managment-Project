export type Feature = {
  _id: string;
  name: string;
  description?: string;
  category?: string;
  status?: string;
};

export type MembershipPlan = {
  _id: string;
  name: string;
  description?: string;
  price: number;
  duration: { value: number; unit: "day" | "week" | "month" | string };
  status: "active" | "inactive";
  features?: (string | Feature)[];
  limits?: { personalTrainingSessions?: number; groupClassesPerMonth?: number };
  freezeAllowed?: boolean;
  maxFreezeDays?: number;
};

export type DurationUnit = "day" | "week" | "month";
export type MembershipStatus = "active" | "inactive";
export type MembershipStatusFilter = "all" | MembershipStatus;

export type MembershipSubscriber = {
  id: string;
  name: string;
  email: string;
  phone: string;
  photo?: string;
  status: "active" | "pending" | "inactive";
};

export type MembershipFormState = {
  name: string;
  description: string;
  price: string;
  durationValue: string;
  durationUnit: DurationUnit;
  features: string[];
  status: MembershipStatus;
};
