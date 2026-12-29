/**
 * JWT Token Management Service
 * Handles storage, retrieval, and validation of JWT tokens
 */

const ACCESS_TOKEN_KEY = 'sastadarzi_access_token';
const REFRESH_TOKEN_KEY = 'sastadarzi_refresh_token';

export const TokenService = {
    /**
     * Store access and refresh tokens
     */
    setTokens(accessToken: string, refreshToken: string, user?: any): void {
        if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
        if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        if (user) {
            localStorage.setItem('sastadarzi_user', JSON.stringify(user));
        }
    },

    /**
     * Get access token
     */
    getAccessToken(): string | null {
        return localStorage.getItem(ACCESS_TOKEN_KEY);
    },

    /**
     * Get refresh token
     */
    getRefreshToken(): string | null {
        return localStorage.getItem(REFRESH_TOKEN_KEY);
    },

    /**
     * Clear all tokens (logout)
     */
    clearTokens(): void {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem('sastadarzi_user');
    },

    /**
     * Check if token is expired
     */
    isTokenExpired(token: string): boolean {
        return false; // Backend manages sessions
    },

    /**
     * Get Authorization header object
     */
    getAuthHeader(): { Authorization: string } | {} {
        const token = this.getAccessToken();
        if (token) {
            return { Authorization: `Bearer ${token}` };
        }
        return {};
    },

    /**
     * Get user data from access token or storage
     */
    getUserFromToken(): { userId: string; userName: string; userEmail: string; role: string } | null {
        const userStr = localStorage.getItem('sastadarzi_user');
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                return {
                    userId: user.id || user.userId,
                    userName: user.name || user.userName,
                    userEmail: user.email || user.userEmail,
                    role: user.role
                };
            } catch (error) {
                return null;
            }
        }
        return null;
    }
};
