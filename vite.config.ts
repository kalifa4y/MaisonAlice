import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true
  },
  build: {
    // Hashed bundles live in /static (cached forever by netlify.toml),
    // apart from the stable-named images in public/assets.
    assetsDir: 'static'
  }
});
