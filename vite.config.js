import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Vercel Services routes same-origin API requests. Vite's proxy is for standalone dev.
  server: mode === 'vercel' ? undefined : { proxy: { '/api': 'http://127.0.0.1:8000' } },
}));
