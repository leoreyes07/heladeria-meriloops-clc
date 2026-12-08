import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// Security headers (including Content-Security-Policy) are served as HTTP headers via public/_headers on Netlify.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    // Restrict dev server to localhost for security
    host: 'localhost',
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    hmr: process.env.DISABLE_HMR !== 'true',
    // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
