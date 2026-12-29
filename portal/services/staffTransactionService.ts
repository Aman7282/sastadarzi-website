import { portalFetch } from '../services/portalFetch';
import { StaffTransaction } from "../types";
import { API_BASE_URL } from '../config/api';

const API_URL = API_BASE_URL;

const FETCH_OPTIONS: RequestInit = {
  credentials: "include",
  headers: { "Content-Type": "application/json" }
};

/* ============ GET ALL TRANSACTIONS ============ */
export async function getStaffTransactionsApi(): Promise<StaffTransaction[]> {
  const res = await portalFetch(`${API_URL}?action=getStaffTransactions`, FETCH_OPTIONS);
  const json = await res.json();

  if (!json.success) throw new Error(json.error || "Failed to load transactions");
  return json.data;
}

/* ============ SAVE TRANSACTION ============ */
export async function saveStaffTransactionApi(tx: StaffTransaction) {
  const res = await portalFetch(`${API_URL}?action=saveStaffTransaction`, {
    ...FETCH_OPTIONS,
    method: "POST",
    body: JSON.stringify(tx)
  });

  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Failed to save transaction");
}
