import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
/** The corner is built on its own, into dist/corner, so the game's own files do not change. The game never links to it. */
export default defineConfig({ root: fileURLToPath(new URL('.', import.meta.url)), base: './', publicDir: false, build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, outDir: '../../dist/corner', emptyOutDir: true } });
