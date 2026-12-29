import { portalFetch } from '../services/portalFetch';
import type { SavedMeasurementSet } from '../types';
import { API_BASE_URL } from '../config/api';
import { TokenService } from './tokenService';

const API = API_BASE_URL;

export const SavedMeasurementsService = {
    /**
     * Get all saved measurements for current user
     */
    async getAll(): Promise<SavedMeasurementSet[]> {
        const res = await portalFetch(`${API}?action=getSavedMeasurements`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch measurements');
        }

        return json.data.measurements;
    },

    /**
     * Get a single saved measurement by ID
     */
    async getById(id: string): Promise<SavedMeasurementSet> {
        const res = await portalFetch(`${API}?action=getSavedMeasurement&id=${id}`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Measurement not found');
        }

        return json.data.measurement;
    },

    /**
     * Save (create or update) a measurement set
     */
    async save(data: Partial<SavedMeasurementSet>): Promise<{ id: string }> {
        const res = await portalFetch(`${API}?action=saveMeasurement`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify(data),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to save measurement');
        }

        return json.data;
    },

    /**
     * Delete a saved measurement
     */
    async delete(id: string): Promise<void> {
        const res = await portalFetch(`${API}?action=deleteMeasurement&id=${id}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to delete measurement');
        }
    },

    /**
     * Set a measurement as default
     */
    async setDefault(id: string): Promise<void> {
        const res = await portalFetch(`${API}?action=setDefaultMeasurement&id=${id}`, {
            method: 'POST',
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to set default');
        }
    },
};
