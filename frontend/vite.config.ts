import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The backend runs on :4000. The dev server (and `vite preview`) forward API
// calls and media files to it, so the browser only ever talks to one origin.
const backend = { target: 'http://localhost:4000', changeOrigin: true };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { '/api': backend, '/media': backend } },
  preview: { port: 4173, proxy: { '/api': backend, '/media': backend } },
});
