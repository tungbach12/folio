import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

const rootDir = import.meta.dirname;

export default defineConfig({
  root: resolve(rootDir, 'src'),
  base: './',
  plugins: [preact()],
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: true,
    target: 'chrome110',
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        popup: resolve(rootDir, 'src/bg/popup.html'),
        options: resolve(rootDir, 'src/bg/options.html'),
        guide: resolve(rootDir, 'src/bg/guide.html'),
        update: resolve(rootDir, 'src/bg/update.html'),
        legal: resolve(rootDir, 'src/bg/legal.html'),
        offscreen: resolve(rootDir, 'src/bg/offscreen.html'),
      },
    },
  },
});
