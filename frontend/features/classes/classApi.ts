import axios from "axios";
import axiosClient from "@/lib/axios";
import type {
  ClassBookingMember,
  ClassPayload,
  ClassTrainer,
  GymClass,
} from "@/types/admin/classes/class.types";

const CLASSES_URL = "/api/classes";

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  try {
    const response = await axiosClient.request<{ data: T }>({ url, method, data: body });
    return response.data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const data = error.response?.data as { message?: string } | undefined;
      throw new Error(data?.message || error.message || "Class request failed.");
    }
    throw error;
  }
}

/* ---------- admin + member (backend role ke hisab se filter karta hai) ---------- */
export const listClasses = () => request<GymClass[]>(CLASSES_URL);

/* ---------- admin ---------- */
export const listClassTrainers = () => request<ClassTrainer[]>(`${CLASSES_URL}/trainers`);

export const saveClass = (id: string | undefined, payload: ClassPayload) =>
  request<GymClass>(id ? `${CLASSES_URL}/${id}` : CLASSES_URL, id ? "PUT" : "POST", payload);

export const deleteClass = (id: string) => request<unknown>(`${CLASSES_URL}/${id}`, "DELETE");

export const listClassBookings = (id: string) =>
  request<ClassBookingMember[]>(`${CLASSES_URL}/${id}/bookings`);

/* ---------- member ---------- */
export const enrollInClass = (id: string) => request<unknown>(`${CLASSES_URL}/${id}/enroll`, "POST");

export const cancelClassEnrollment = (id: string) =>
  request<unknown>(`${CLASSES_URL}/${id}/enroll`, "DELETE");