import { build } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureAppIcons } from '../electron/icons.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, '..');

async function bundleNodeEntry(entryName, outFileName) {
  await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      outDir: path.join(appRoot, 'dist-electron'),
      emptyOutDir: false,
      ssr: path.join(appRoot, 'electron', entryName),
      lib: {
        entry: path.join(appRoot, 'electron', entryName),
        formats: ['cjs'],
        fileName: () => outFileName,
      },
      rollupOptions: {
        external: ['electron', /^node:/],
        output: {
          entryFileNames: outFileName,
        },
      },
    },
  });
}

await bundleNodeEntry('main.ts', 'main.cjs');
await bundleNodeEntry('preload.ts', 'preload.cjs');

ensureAppIcons(path.join(appRoot, 'build'));
console.log('Built Electron main/preload bundles and Windows icons.');
