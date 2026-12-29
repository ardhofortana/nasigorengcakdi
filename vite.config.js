import { defineConfig } from 'vite';
import { luring } from './alat/luring.js';
// base './' supaya hasil build jalan di folder mana pun: link resmi, link percobaan, atau di dalam aplikasi
export default defineConfig({ base: './', build: { target: 'es2022', modulePreload: { polyfill: false }, chunkSizeWarningLimit: 1500 }, plugins: [luring()] });
