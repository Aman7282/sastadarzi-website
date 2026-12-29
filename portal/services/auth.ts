import { portalFetch } from '../services/portalFetch';
import { API_BASE_URL } from '../config/api';
import { TokenService } from './tokenService';

const API = API_BASE_URL;

export const AuthService = {
  async login(email: string, password: string) {
    const res = await portalFetch(`${API}?action=adminLogin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password }),
    });

    const json = await res.json();

    if (json.success === true && json.data) {
      TokenService.setTokens(json.data.accessToken, json.data.refreshToken, json.data.user || { role: json.data.role || 'admin' });
      return json.data.user || true;
    }

    throw new Error(json.error || 'Invalid credentials');
  },

  async logout() {
    await portalFetch(`${API}?action=adminLogout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...TokenService.getAuthHeader()
      }
    });
    TokenService.clearTokens();
  },

  async isAuthenticated() {
    const res = await portalFetch(`${API}?action=checkAuth`, {
      headers: TokenService.getAuthHeader()
    });

    const json = await res.json();
    return json.data?.authenticated === true;
  },

  async getCurrentUser() {
    const res = await portalFetch(`${API}?action=checkAuth`, {
      headers: TokenService.getAuthHeader()
    });
    const json = await res.json();
    if (json.success && json.data.authenticated) {
        return json.data.user;
    }
    return null;
  }
};
