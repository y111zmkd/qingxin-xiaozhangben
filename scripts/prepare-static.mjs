import { copyFile, cp, mkdir } from 'node:fs/promises';

await mkdir('public', { recursive: true });
await Promise.all([
  copyFile('index.html', 'public/index.html'),
  copyFile('styles.css', 'public/styles.css'),
  copyFile('app.js', 'public/app.js'),
  copyFile('manifest.webmanifest', 'public/manifest.webmanifest'),
  copyFile('sw.js', 'public/sw.js'),
]);
await cp('assets', 'public/assets', { recursive: true });
