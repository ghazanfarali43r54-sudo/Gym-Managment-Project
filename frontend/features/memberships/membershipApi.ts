import axios from "axios";
import axiosClient from "@/lib/axios";
import type { Feature, MembershipPlan, MembershipSubscriber } from "@/types/admin/memberships/membership.types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001";
const PLANS_URL = `${API_BASE}/api/membership-plans`;
const FEATURES_URL = `${API_BASE}/api/features`;

async function request<T>(
  url: string,
  options: { method?: string; body?: string } = {}
): Promise<T> {
  try {
    const response = await axiosClient.request<T>({
      url,
      method: options.method,
      data: options.body,
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const responseData = error.response?.data as
        | { message?: string; error?: string }
        | undefined;
      throw new Error(
        responseData?.message ||
          responseData?.error ||
          error.message ||
          "Membership request failed."
      );
    }
    throw error;
  }
}

function unwrap<T>(body: unknown, keys: string[]): T {
  if (body == null) return body as T;
  if (Array.isArray(body)) return body as T;
  if (typeof body === "object") {
    const record = body as Record<string, unknown>;
    for (const key of keys) if (record[key] !== undefined) return record[key] as T;
  }
  return body as T;
}

export async function listMembershipPlans() {
  const body = await request<unknown>(PLANS_URL);
  const plans = unwrap<MembershipPlan[]>(body, ["data", "plans", "membershipPlans"]);
  return Array.isArray(plans) ? plans : [];
}

export async function listMembershipFeatures() {
  const body = await request<unknown>(FEATURES_URL);
  const features = unwrap<Feature[]>(body, ["data", "features"]);
  return Array.isArray(features) ? features : [];
}

export async function listMembershipSubscribers() {
  const body = await request<unknown>(`${PLANS_URL}/subscribers`);
  const grouped = unwrap<Record<string, MembershipSubscriber[]>>(body, ["data", "subscribers"]);
  return grouped && typeof grouped === "object" ? grouped : {};
}

export function deleteMembershipPlan(id: string) {
  return request(`${PLANS_URL}/${id}`, { method: "DELETE" });
}

export async function getMembershipPlan(id: string) {
  const plans = await listMembershipPlans();
  const plan = plans.find((item) => item._id === id);
  if (!plan) throw new Error("Membership plan not found.");
  return plan;
}

export function saveMembershipPlan(id: string | undefined, payload: unknown) {
  return request(id ? `${PLANS_URL}/${id}` : PLANS_URL, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
}
