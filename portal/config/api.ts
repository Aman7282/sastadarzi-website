// The frontend talks to the Node API in both development and production.
export const API_BASE_URL = import.meta.env.VITE_NODE_API_URL || (import.meta.env.DEV ? "/api-proxy" : "/app/api");
export const BASE_URL = import.meta.env.VITE_BASE_URL || window.location.origin + "/app";
