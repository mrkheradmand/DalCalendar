import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  base: './',
  resolve: {
    alias: {
      '@dal/core': path.resolve(__dirname, '../core/src'),
      '@dal/assets': path.resolve(__dirname, '../core/assets'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
