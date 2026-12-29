import { portalFetch } from '../services/portalFetch';
import type { User, UserRegistration, UserSession } from '../types';
import { API_BASE_URL } from '../config/api';
import { TokenService } from './tokenService';

const API = API_BASE_URL;

export const UserAuthService = {
    /**
     * Register a new user
     */
    async register(data: UserRegistration): Promise<{ userId: string; message: string }> {
        const res = await portalFetch(`${API}?action=userRegister`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Registration failed');
        }

        return json.data;
    },

    /**
     * Login user
     */
    async login(email: string, password: string): Promise<UserSession> {
        try {
            const res = await portalFetch(`${API}?action=userLogin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            // Read response as text first
            const text = await res.text();

            let json;
            try {
                json = JSON.parse(text);
            } catch (parseError) {
                // If JSON parsing fails, the server likely returned HTML (error page)
                console.error('Server returned non-JSON response:', text.substring(0, 500));
                throw new Error('Server error - please check if the backend is running correctly');
            }

            if (!json.success) {
                throw new Error(json.error || 'Login failed');
            }

            // Store JWT tokens from data object
            TokenService.setTokens(json.data.accessToken, json.data.refreshToken, json.data.user);

            return json.data.user;
        } catch (err: any) {
            // Re-throw with original message if it's already our custom error
            throw err;
        }
    },

    /**
     * Logout user
     */
    async logout(): Promise<void> {
        await portalFetch(`${API}?action=userLogout`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            }
        });

        // Clear tokens from storage
        TokenService.clearTokens();
    },

    /**
     * Get current user session
     */
    async getCurrentUser(): Promise<UserSession | null> {
        const res = await portalFetch(`${API}?action=checkUserAuth`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (json.success && json.data.authenticated) {
            return json.data.user;
        }

        return null;
    },

    /**
     * Check if user is authenticated
     */
    async isAuthenticated(): Promise<boolean> {
        const res = await portalFetch(`${API}?action=checkUserAuth`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();
        return json.data?.authenticated === true;
    },

    /**
     * Get full user profile
     */
    async getProfile(): Promise<User> {
        const res = await portalFetch(`${API}?action=getUserProfile`, {
            headers: TokenService.getAuthHeader()
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to fetch profile');
        }

        return json.data.user;
    },

    /**
     * Update user profile
     */
    async updateProfile(data: Partial<User>): Promise<void> {
        const res = await portalFetch(`${API}?action=updateUserProfile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...TokenService.getAuthHeader()
            },
            body: JSON.stringify(data),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to update profile');
        }
    },

    /**
     * Refresh access token using refresh token
     */
    async refreshAccessToken(): Promise<boolean> {
        const refreshToken = TokenService.getRefreshToken();

        if (!refreshToken) {
            return false;
        }

        try {
            const res = await portalFetch(`${API}?action=refreshToken`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken }),
            });

            const json = await res.json();

            if (json.success && json.data?.accessToken) {
                // Update access token (keep same refresh token)
                const currentRefreshToken = TokenService.getRefreshToken();
                if (currentRefreshToken) {
                    TokenService.setTokens(json.data.accessToken, currentRefreshToken);
                }
                return true;
            }

            return false;
        } catch (error) {
            console.error('Token refresh failed:', error);
            return false;
        }
    },

    /**
     * Request password reset (forgot password)
     */
    async forgotPassword(email: string): Promise<{ message: string; resetToken?: string; email?: string }> {
        const res = await portalFetch(`${API}?action=forgotPassword`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to request password reset');
        }

        return json.data;
    },

    /**
     * Verify reset token validity
     */
    async verifyResetToken(token: string): Promise<{ valid: boolean; email: string }> {
        const res = await portalFetch(`${API}?action=verifyResetToken`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Invalid or expired token');
        }

        return json.data;
    },

    /**
     * Reset password with token
     */
    async resetPassword(token: string, newPassword: string): Promise<{ message: string; email: string }> {
        const res = await portalFetch(`${API}?action=resetPassword`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, newPassword }),
        });

        const json = await res.json();

        if (!json.success) {
            throw new Error(json.error || 'Failed to reset password');
        }

        return json.data;
    }
};
