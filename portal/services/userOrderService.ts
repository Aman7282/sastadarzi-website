import { portalFetch } from '../services/portalFetch';
import type { Order, UserDashboardStats } from '../types';
import { API_BASE_URL } from '../config/api';
import { TokenService } from './tokenService';

const API = API_BASE_URL;

export const UserOrderService = {
    /**
     * Create a new order from user side
     */
    async create(orderData: Partial<Order>): Promise<{ id: string }> {
        const res = await portalFetch(`${API}?action=createUserOrder`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify(orderData),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to create order');
        }

        return json.data;
    },

    /**
     * Create a draft order from a design
     */
    async createDraft(designId: string): Promise<{ id: string }> {
        const res = await portalFetch(`${API}?action=createDraftOrder`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify({ design_id: designId }),
        });

        const json = await res.json();
        if (!json.success) {
            throw new Error(json.error || 'Failed to create draft');
        }

        return json.data;
    },

    /**
     * Update an order (e.g. during multi-step flow)
     */
    async update(orderId: string, orderData: Partial<Order>): Promise<void> {
        const res = await portalFetch(`${API}?action=updateUserOrder&orderId=${orderId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify(orderData),
        });

        const json = await res.json();
        if (!json.success) {
            throw new Error(json.error || 'Failed to update order');
        }
    },

    /**
     * Get all orders for current user
     */
    async getMyOrders(): Promise<Order[]> {
        const res = await portalFetch(`${API}?action=getUserOrders`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch orders');
        }

        return json.data.orders;
    },

    /**
     * Get detailed view of a single order
     */
    async getOrderDetail(id: string): Promise<Order> {
        const res = await portalFetch(`${API}?action=getUserOrderDetail&orderId=${id}`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Order not found');
        }

        return json.data.order;
    },

    /**
     * Cancel an order (only if status is Pending)
     */
    async cancelOrder(id: string): Promise<void> {
        const res = await portalFetch(`${API}?action=cancelUserOrder&orderId=${id}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to cancel order');
        }
    },

    /**
     * Get dashboard statistics for user
     */
    async getDashboardStats(): Promise<UserDashboardStats> {
        const res = await portalFetch(`${API}?action=getUserDashboardStats`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch stats');
        }

        return json.data.stats;
    },
};
