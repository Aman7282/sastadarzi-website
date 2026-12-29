import { portalFetch } from '../services/portalFetch';
import type { Design, DesignComment, DesignCategory } from '../types';
import { API_BASE_URL, BASE_URL } from '../config/api';
import { TokenService } from './tokenService';

const API = API_BASE_URL;

/**
 * Converts a relative image path like "backend/uploads/designs/abc.jpg"
 * into a full URL using the server's BASE_URL.
 * Absolute URLs (http/https) and base64 data URIs are returned as-is.
 */
function getImageUrl(path: string | null | undefined): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
        return path;
    }
    // Remove leading slash if present to avoid double slashes
    return `${BASE_URL}/${path.replace(/^\//, '')}`;
}

/** Apply full image URL to a design object */
function normalizeDesign(design: Design): Design {
    return { ...design, imageUrl: getImageUrl(design.imageUrl) };
}

export const DesignService = {
    /**
     * Browse public designs with optional filters
     */
    async browse(filters?: { category?: DesignCategory; limit?: number; offset?: number }): Promise<Design[]> {
        let url = `${API}?action=getAllDesigns`;

        if (filters?.category && filters.category !== 'All') {
            url += `&category=${encodeURIComponent(filters.category)}`;
        }
        if (filters?.limit) {
            url += `&limit=${filters.limit}`;
        }
        if (filters?.offset) {
            url += `&offset=${filters.offset}`;
        }

        const res = await portalFetch(url, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch designs');
        }

        return json.data.designs.map(normalizeDesign);
    },

    /**
     * Get single design detail with comments
     */
    async getById(id: string): Promise<Design & { comments: DesignComment[] }> {
        const res = await portalFetch(`${API}?action=getDesignDetail&id=${id}`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Design not found');
        }

        return normalizeDesign(json.data.design) as Design & { comments: DesignComment[] };
    },

    /**
     * Get current user's uploaded designs
     */
    async getUserDesigns(): Promise<Design[]> {
        const res = await portalFetch(`${API}?action=getUserDesigns`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch user designs');
        }

        return json.data.designs.map(normalizeDesign);
    },

    /**
     * Get designs liked by current user
     */
    async getLikedDesigns(): Promise<Design[]> {
        const res = await portalFetch(`${API}?action=getLikedDesigns`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch liked designs');
        }

        return json.data.designs.map(normalizeDesign);
    },

    /**
     * Upload a new design
     */
    /**
     * Get saved designs
     */
    async getSavedDesigns(): Promise<Design[]> {
        const res = await portalFetch(`${API}?action=getSavedDesigns`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch saved designs');
        }

        return json.data.designs.map(normalizeDesign);
    },

    /**
     * Upload a new design
     */
    async upload(data: {
        title: string;
        description?: string;
        category: DesignCategory;
        imageUrl: string;
        tags?: string[];
        visibility: 'Public' | 'Private';
    }): Promise<{ id: string }> {
        const res = await portalFetch(`${API}?action=uploadDesign`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify(data),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to upload design');
        }

        return json.data;
    },

    /**
     * Update an existing design
     */
    async update(id: string, data: Partial<Design>): Promise<void> {
        const res = await portalFetch(`${API}?action=updateDesign&id=${id}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify(data),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to update design');
        }
    },

    /**
     * Delete a design
     */
    async delete(id: string): Promise<void> {
        const res = await portalFetch(`${API}?action=deleteDesign&id=${id}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to delete design');
        }
    },

    /**
     * Toggle like on a design
     */
    async toggleLike(id: string): Promise<{ liked: boolean }> {
        const res = await portalFetch(`${API}?action=toggleLikeDesign&designId=${id}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to toggle like');
        }

        return json.data;
    },

    /**
     * Toggle save/bookmark on a design
     */
    async toggleSave(id: string): Promise<{ saved: boolean }> {
        const res = await portalFetch(`${API}?action=toggleSaveDesign&designId=${id}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to toggle save');
        }

        return json.data;
    },

    /**
     * Add a comment to a design
     */
    async addComment(designId: string, comment: string): Promise<{ id: string }> {
        const res = await portalFetch(`${API}?action=addDesignComment&designId=${designId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify({ comment }),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to add comment');
        }

        return json.data;
    },

    /**
     * Delete a comment
     */
    async deleteComment(commentId: string): Promise<void> {
        const res = await portalFetch(`${API}?action=deleteDesignComment&id=${commentId}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to delete comment');
        }
    },
};
