import type { Feature, MembershipFormState, MembershipPlan } from "@/types/admin/memberships/membership.types";

export const initialMembershipForm: MembershipFormState = {
  name: "",
  description: "",
  price: "",
  durationValue: "",
  durationUnit: "month",
  features: [],
  status: "active",
};

export const formatMembershipPrice = (price: number) =>
  "Rs. " + price.toLocaleString("en-PK");

export const formatMembershipDuration = (duration: MembershipPlan["duration"]) =>
  `${duration.value} ${duration.unit}${duration.value > 1 ? "s" : ""}`;

export function toFeatureArray(value: unknown): (string | Feature)[] {
  if (Array.isArray(value)) return value as (string | Feature)[];
  return value ? [value as string | Feature] : [];
}

export function featureIdOf(feature: string | Feature): string {
  return typeof feature === "string" ? feature : feature._id;
}

export function getMembershipFeatureIds(features: unknown): string[] {
  if (!Array.isArray(features)) return [];
  return features
    .map((feature) => typeof feature === "string" ? feature : feature?._id)
    .filter(Boolean);
}

const PLAN_NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .,'&()\-]*$/u;
export const MAX_MEMBERSHIP_DESCRIPTION_LENGTH = 500;

export function isValidMembershipPlanName(value: string) {
  const name = value.trim();
  return name.length > 0 && name.length <= 80 && PLAN_NAME_PATTERN.test(name);
}

export function hasValidMembershipTextContent(value: string) {
  return !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value);
}
