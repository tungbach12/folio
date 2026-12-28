import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

const rootDir = import.meta.dirname;

export default defineConfig({
  plugins: [preact()],
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: false,
    target: 'chrome110',
    cssCodeSplit: false,
    lib: {
      entry: resolve(rootDir, 'src/fg/main.tsx'),
      name: 'ODHFrontendApp',
      formats: ['iife'],
      fileName: () => 'fg/js/frontend.js',
    },
  },
});
