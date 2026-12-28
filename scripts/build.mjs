import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = path.resolve(import.meta.dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const viteBin = path.join(rootDir, 'node_modules/vite/bin/vite.js');

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const srcPath = path.join(from, entry.name);
    const dstPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

for (const config of ['vite.config.mts', 'vite.sw.config.mts', 'vite.fg.config.mts']) {
  execFileSync(process.execPath, [viteBin, 'build', '--config', path.join(rootDir, config)], {
    stdio: 'inherit',
    cwd: rootDir,
  });
}

for (const dir of ['_locales', 'img']) {
  copyDir(path.join(srcDir, dir), path.join(distDir, dir));
}

fs.copyFileSync(path.join(srcDir, 'manifest.json'), path.join(distDir, 'manifest.json'));
console.log('Built Folio extension into dist/');
