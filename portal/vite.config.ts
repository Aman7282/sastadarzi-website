import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');
  
  const target = env.VITE_NODE_API_TARGET || 'http://127.0.0.1:3001';

  return {
    base: "/app/",
    plugins: [react()],
    server: {
      port: 5174,
      proxy: {
        '/api-proxy': {
          target: target,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api-proxy/, '/app/api'),
        },
      },
    },
  };
});
