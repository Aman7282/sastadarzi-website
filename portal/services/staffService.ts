import { portalFetch } from '../services/portalFetch';
import { Staff } from "../types";
import { API_BASE_URL } from '../config/api';

const API_URL = API_BASE_URL;


const FETCH_OPTIONS: RequestInit = {
  credentials: "include",
  headers: { "Content-Type": "application/json" }
};

/* ================= GET ALL STAFF ================= */
export async function getAllStaffApi(): Promise<Staff[]> {
  const res = await portalFetch(`${API_URL}?action=getAllStaff`, FETCH_OPTIONS);
  const json = await res.json();

  if (!json.success) throw new Error(json.error || "Failed to load staff");
  return json.data;
}

/* ================= SAVE STAFF ================= */
export async function saveStaffApi(staff: Staff) {
  const res = await portalFetch(`${API_URL}?action=saveStaff`, {
    ...FETCH_OPTIONS,
    method: "POST",
    body: JSON.stringify(staff)
  });

  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to save staff");
}

/* ================= DELETE STAFF ================= */
export async function deleteStaffApi(id: string) {
  const res = await portalFetch(`${API_URL}?action=deleteStaff&id=${id}`, FETCH_OPTIONS);
  const json = await res.json();

  if (!json.success) throw new Error(json.error || "Failed to delete staff");
}
