import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, the browser only ever talks to the Vite server (same origin), and Vite forwards
// API calls to the right Spring Boot service. That is why no CORS config is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': 'http://localhost:8080',
      '/api/inventory': 'http://localhost:8081',
      '/api/orders': 'http://localhost:8081',
      '/api/deliveries': 'http://localhost:8082',
    },
  },
});
