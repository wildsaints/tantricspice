import { defineConfig } from 'vite';
// Relative base so the build works at any GitHub Pages path (user site or /repo/ subpath).
export default defineConfig({ base: './', build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } });
