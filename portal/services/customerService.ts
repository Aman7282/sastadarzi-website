import { portalFetch } from '../services/portalFetch';
import { Customer } from "../types";
import { API_BASE_URL } from '../config/api';


const API_URL = API_BASE_URL;


/* ================== COMMON FETCH OPTIONS ================== */
const FETCH_OPTIONS: RequestInit = {
  credentials: "include", // REQUIRED for PHP sessions
};

/* ================== GET ALL CUSTOMERS ================== */
export async function getAllCustomersApi(): Promise<Customer[]> {
  try {
    const res = await portalFetch(`${API_URL}?action=getAllCustomers`, FETCH_OPTIONS);
    const json = await res.json();

    if (!json?.success) {
      console.error("getAllCustomersApi failed:", json);
      return [];
    }

    // ✅ always return array
    return Array.isArray(json.data) ? (json.data as Customer[]) : [];
  } catch (err) {
    console.error("getAllCustomersApi error:", err);
    return [];
  }
}

/* ================== GET SINGLE CUSTOMER ================== */
export async function getCustomerApi(id: string): Promise<Customer | null> {
  try {
    if (!id) return null;

    const res = await portalFetch(
      `${API_URL}?action=getCustomer&id=${encodeURIComponent(id)}`,
      FETCH_OPTIONS
    );

    const json = await res.json();

    if (!json?.success) {
      console.error("getCustomerApi failed:", json);
      return null;
    }

    // 🔥 FIX: backend may return array OR object
    if (Array.isArray(json.data)) {
      return json.data.length ? (json.data[0] as Customer) : null;
    }

    return (json.data as Customer) ?? null;
  } catch (err) {
    console.error("getCustomerApi error:", err);
    return null;
  }
}

/* ================== SAVE CUSTOMER ================== */
export async function saveCustomerApi(customer: Customer) {
  try {
    const res = await portalFetch(`${API_URL}?action=saveCustomer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(customer),
    });

    const json = await res.json();

    if (!json?.success) {
      console.error("saveCustomerApi failed:", json);
      return null;
    }

    return json.data;
  } catch (err) {
    console.error("saveCustomerApi error:", err);
    return null;
  }
}

/* ================== DELETE CUSTOMER ================== */
export async function deleteCustomerApi(id: string) {
  try {
    if (!id) return null;

    const res = await portalFetch(
      `${API_URL}?action=deleteCustomer&id=${encodeURIComponent(id)}`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    const json = await res.json();

    if (!json?.success) {
      console.error("deleteCustomerApi failed:", json);
      return null;
    }

    return json.data;
  } catch (err) {
    console.error("deleteCustomerApi error:", err);
    return null;
  }
}
