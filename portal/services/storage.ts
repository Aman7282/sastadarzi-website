import { portalFetch } from '../services/portalFetch';
﻿import { Customer, Order, Staff, StaffTransaction } from '../types';
import { API_BASE_URL } from '../config/api';


const API_URL = API_BASE_URL;

// Smart Offline Mode: If backend fails once, switch to offline for the session
let isOfflineMode = false;

// Helper to check if API response is valid JSON
const handleResponse = async (response: Response) => {
  if (!response.ok) {
    throw new Error(`Server Error: ${response.status}`);
  }

  // Read text first to debug if JSON parsing fails (common with PHP warnings/errors in output)
  const text = await response.text();
  try {
    const json = JSON.parse(text);
    // Some PHP scripts might return {success: false, error: ...}
    if (json && json.success === false) {
      throw new Error(json.error || 'API Error');
    }
    return json;
  } catch (e) {
    console.warn("Server returned invalid JSON. Raw response:", text);
    if (!text.trim()) return {};
    throw new Error("Server returned non-JSON response");
  }
};

// Robust fetch with timeout
const fetchWithTimeout = async (resource: string, options: any = {}) => {
  const { timeout = 8000, ...rest } = options;

  const fetchPromise = portalFetch(resource, rest);
  const timeoutPromise = new Promise<Response>((_, reject) => {
    setTimeout(() => reject(new Error('Request timed out')), timeout);
  });

  return Promise.race([fetchPromise, timeoutPromise]);
};

// --- GENERIC LOCAL STORAGE HELPERS ---

const getLocal = (key: string): any[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("LocalStorage Read Error", e);
    return [];
  }
};

const saveLocal = (key: string, item: any) => {
  try {
    const items = getLocal(key);
    const index = items.findIndex((i: any) => i.id === item.id);
    if (index >= 0) items[index] = item;
    else items.push(item);
    localStorage.setItem(key, JSON.stringify(items));
  } catch (e) {
    console.error("LocalStorage Save Error", e);
  }
};

const deleteLocal = (key: string, id: string) => {
  try {
    const items = getLocal(key);
    const filtered = items.filter((i: any) => i.id !== id);
    localStorage.setItem(key, JSON.stringify(filtered));
  } catch (e) {
    console.error("LocalStorage Delete Error", e);
  }
};

// --- CUSTOMERS ---

export const getCustomers = async (): Promise<Customer[]> => {
  if (isOfflineMode) return getLocal('sastadarzi_data');

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=getCustomers`, { timeout: 5000 });
    const data = await handleResponse(response);

    if (Array.isArray(data)) {
      // Sync to local storage for offline backup
      localStorage.setItem('sastadarzi_data', JSON.stringify(data));
      return data;
    }
    return [];
  } catch (e) {
    console.warn("Backend unavailable (getCustomers), switching to offline mode.", e);
    isOfflineMode = true;
    return getLocal('sastadarzi_data');
  }
};

export const saveCustomer = async (customer: Customer): Promise<void> => {
  // Always save to local storage as backup/primary
  saveLocal('sastadarzi_data', customer);

  if (isOfflineMode) return;

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=saveCustomer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(customer),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) {
    console.warn("Backend save failed, using LocalStorage only.", e);
  }
};

export const deleteCustomer = async (id: string): Promise<void> => {
  deleteLocal('sastadarzi_data', id);

  if (isOfflineMode) return;

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=deleteCustomer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) {
    console.warn("Backend delete failed, using LocalStorage only.", e);
  }
};

export const getCustomerById = async (id: string): Promise<Customer | undefined> => {
  const customers = await getCustomers();
  return customers.find(c => c.id === id);
};

// --- ORDERS ---

export const getOrders = async (): Promise<Order[]> => {
  if (isOfflineMode) return getLocal('sastadarzi_orders');

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=getOrders`, { timeout: 5000 });
    const data = await handleResponse(response);

    if (Array.isArray(data)) {
      localStorage.setItem('sastadarzi_orders', JSON.stringify(data));
      return data;
    }
    return [];
  } catch (e) {
    console.warn("Backend unavailable (getOrders).", e);
    isOfflineMode = true;
    return getLocal('sastadarzi_orders');
  }
};

export const saveOrder = async (order: Order): Promise<void> => {
  saveLocal('sastadarzi_orders', order);

  if (isOfflineMode) return;

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=saveOrder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) {
    console.warn("Backend saveOrder failed", e);
  }
};

export const deleteOrder = async (id: string): Promise<void> => {
  deleteLocal('sastadarzi_orders', id);

  if (isOfflineMode) return;

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=deleteOrder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) {
    console.warn("Backend deleteOrder failed", e);
  }
};

export const getOrdersByCustomer = async (customerId: string): Promise<Order[]> => {
  const orders = await getOrders();
  return orders.filter(o => o.customerId === customerId).sort((a, b) => b.createdAt - a.createdAt);
};

// --- STAFF ---

export const getStaff = async (): Promise<Staff[]> => {
  if (isOfflineMode) return getLocal('sastadarzi_staff');

  try {
    const response = await fetchWithTimeout(`${API_URL}?action=getStaff`, { timeout: 5000 });
    const data = await handleResponse(response);
    if (Array.isArray(data)) {
      localStorage.setItem('sastadarzi_staff', JSON.stringify(data));
      return data;
    }
    return [];
  } catch (e) {
    console.warn("Backend unavailable (getStaff).", e);
    // Only switch offline if this specific request fails hard, logic handled in catch
    return getLocal('sastadarzi_staff');
  }
};

export const saveStaff = async (staff: Staff): Promise<void> => {
  saveLocal('sastadarzi_staff', staff);
  if (isOfflineMode) return;
  try {
    const response = await fetchWithTimeout(`${API_URL}?action=saveStaff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(staff),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) { console.warn("Backend saveStaff failed", e); }
};

export const deleteStaff = async (id: string): Promise<void> => {
  deleteLocal('sastadarzi_staff', id);
  if (isOfflineMode) return;
  try {
    const response = await fetchWithTimeout(`${API_URL}?action=deleteStaff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) { console.warn("Backend deleteStaff failed", e); }
};

export const getStaffTransactions = async (): Promise<StaffTransaction[]> => {
  if (isOfflineMode) return getLocal('sastadarzi_transactions');
  try {
    const response = await fetchWithTimeout(`${API_URL}?action=getStaffTransactions`, { timeout: 5000 });
    const data = await handleResponse(response);
    if (Array.isArray(data)) {
      localStorage.setItem('sastadarzi_transactions', JSON.stringify(data));
      return data;
    }
    return [];
  } catch (e) {
    return getLocal('sastadarzi_transactions');
  }
};

export const saveStaffTransaction = async (tx: StaffTransaction): Promise<void> => {
  saveLocal('sastadarzi_transactions', tx);
  if (isOfflineMode) return;
  try {
    const response = await fetchWithTimeout(`${API_URL}?action=saveStaffTransaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tx),
      timeout: 5000
    });
    await handleResponse(response);
  } catch (e) { console.warn("Backend saveTx failed", e); }
};
