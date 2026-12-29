import { TokenService } from './tokenService';
import { API_BASE_URL } from '../config/api';

export function portalFetch(input: string, init: RequestInit = {}) {
  const url = new URL(input, location.href);
  const api = new URL(API_BASE_URL, location.href);
  const headers = new Headers(init.headers);
  if (url.origin === api.origin && url.pathname === api.pathname && !headers.has('Authorization')) {
    const token = TokenService.getAccessToken();
    if (token) headers.set('Authorization', 'Bearer ' + token);
  }
  return fetch(input, { ...init, headers });
}
