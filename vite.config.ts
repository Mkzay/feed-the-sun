import { defineConfig } from 'vite';
// Relative paths, so the built game also works inside phone, TV and desktop app shells.
export default defineConfig({ base: './', server: { port: 5178, strictPort: true, hmr: false }, build: { target: 'es2022', assetsInlineLimit: 0 } });
