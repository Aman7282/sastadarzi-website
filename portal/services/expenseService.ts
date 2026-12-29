import { portalFetch } from '../services/portalFetch';
import { API_BASE_URL } from '../config/api';

const API = API_BASE_URL;

export interface Expense {
    id: string;
    category: string;
    description: string;
    amount: number;
    date: number;       // Unix timestamp ms
    createdAt?: number;
}

const headers = { 'Content-Type': 'application/json' };

/* ── GET ALL ─────────────────────────────────────── */
export async function getAllExpensesApi(): Promise<Expense[]> {
    const res  = await portalFetch(`${API}?action=getAllExpenses`, { credentials: 'include' });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to load expenses');
    return json.data.expenses as Expense[];
}

/* ── SAVE (CREATE) ───────────────────────────────── */
export async function saveExpenseApi(expense: Expense): Promise<void> {
    const res  = await portalFetch(`${API}?action=saveExpense`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(expense),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to save expense');
}

/* ── UPDATE ──────────────────────────────────────── */
export async function updateExpenseApi(expense: Expense): Promise<void> {
    const res  = await portalFetch(`${API}?action=updateExpense`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(expense),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to update expense');
}

/* ── DELETE ──────────────────────────────────────── */
export async function deleteExpenseApi(id: string): Promise<void> {
    const res  = await portalFetch(`${API}?action=deleteExpense&id=${encodeURIComponent(id)}`, {
        method: 'POST',
        credentials: 'include',
        headers,
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to delete expense');
}
