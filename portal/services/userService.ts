import { portalFetch } from '../services/portalFetch';
﻿import { API_BASE_URL } from "../config/api";

const API = API_BASE_URL;

/* DASHBOARD */
export const getUserDashboardApi = async () => {
  const res = await portalFetch(`${API}?action=getUserDashboard`, {
    credentials: "include",
  });
  const json = await res.json();
  if (!json?.success) {
    throw new Error(json?.error || "Failed to load dashboard");
  }
  return json.data;
};

/* PROFILE */
export const getUserProfileApi = async () => {
  const res = await portalFetch(`${API}?action=getUserProfile`, {
    credentials: "include",
  });
  const json = await res.json();
  if (!json?.success) {
    throw new Error(json?.error || "Failed to load profile");
  }
  return json.data;
};

export const updateUserProfileApi = async (data: any) => {
  const res = await portalFetch(`${API}?action=updateUserProfile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!json?.success) {
    throw new Error(json?.error || "Failed to update profile");
  }
  return json.data;
};

/* ORDERS */
export const getUserOrdersApi = async () => {
  const res = await portalFetch(`${API}?action=getUserOrders`, {
    credentials: "include",
  });
  const json = await res.json();
  if (!json?.success) {
    throw new Error(json?.error || "Failed to load orders");
  }
  return json.data;
};

export const getUserOrderByIdApi = async (orderId: number) => {
  const res = await portalFetch(`${API}?action=getUserOrderById&order_id=${orderId}`, {
    credentials: "include",
  });
  const json = await res.json();
  if (!json?.success) {
    throw new Error(json?.error || "Failed to load order");
  }
  return json.data;
};
