import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('public', { recursive: true });
await Promise.all([
  copyFile('index.html', 'public/index.html'),
  copyFile('styles.css', 'public/styles.css'),
  copyFile('app.js', 'public/app.js'),
]);
