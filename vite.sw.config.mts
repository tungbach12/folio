import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const rootDir = import.meta.dirname;

export default defineConfig({
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: false,
    target: 'chrome110',
    lib: {
      entry: resolve(rootDir, 'src/bg/serviceworker.ts'),
      formats: ['es'],
      fileName: () => 'bg/js/serviceworker.js',
    },
  },
});
