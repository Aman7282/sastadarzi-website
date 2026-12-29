import { portalFetch } from '../services/portalFetch';
import { Order } from "../types";
import { API_BASE_URL } from '../config/api';

const API_URL = API_BASE_URL;

/* ================= SAVE ORDER ================= */
export async function saveOrderApi(order: Order) {
  const res = await portalFetch(`${API_URL}?action=saveOrder`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(order),
    credentials: "include",
  });

  const text = await res.text();

  try {
    const json = JSON.parse(text);
    if (!json.success) {
      throw new Error(json.error || "Order save failed");
    }
    return json.data;
  } catch (err) {
    console.error("❌ Backend returned invalid JSON:");
    console.error(text);
    throw err;
  }
}

/* ================= GET ALL ORDERS ================= */
export async function getAllOrdersApi(): Promise<Order[]> {
  const res = await portalFetch(`${API_URL}?action=getAllOrders`, {
    credentials: "include",
  });

  const json = await res.json();
  return json.success ? json.data : [];
}

/* ================= GET ORDERS BY CUSTOMER ================= */
export async function getOrdersByCustomerApi(
  customerId: string
): Promise<Order[]> {
  const res = await portalFetch(
    `${API_URL}?action=getOrdersByCustomer&customerId=${customerId}`,
    {
      credentials: "include",
    }
  );

  const json = await res.json();
  return json.success ? json.data : [];
}

/* ================= UPDATE ORDER (✅ FIXED) ================= */
export async function updateOrderApi(order: Partial<Order>) {
  const res = await portalFetch(`${API_URL}?action=updateOrder`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(order),
    credentials: "include",
  });

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error || "Update failed");
  }
  return json.data;
}

/* ================= DELETE ORDER (✅ FIXED) ================= */
export async function deleteOrderApi(id: string) {
  const res = await portalFetch(
    `${API_URL}?action=deleteOrder&id=${id}`,
    {
      method: "GET", // 🔥 BACKEND EXPECTS GET, NOT DELETE
      credentials: "include",
    }
  );

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error || "Delete failed");
  }
  return true;
}
