import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
/** The Ring 1 board (index.html), the Market (market.html) and the first corner (street.html) are built on their own, into dist/corner, so the game's own files do not change. The game never links to them. */
export default defineConfig({ root: fileURLToPath(new URL('.', import.meta.url)), base: './', publicDir: false, build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, outDir: '../../dist/corner', emptyOutDir: true, rollupOptions: { input: ['index.html', 'market.html', 'street.html'].map(f => fileURLToPath(new URL(f, import.meta.url))) } } });
