import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Browsers block modules and fetch() on pages opened from disk (file://). This build puts code, styles and
 * models in one classic script, local/joc.js, which index.html loads when it is opened with a double click.
 */
function oneFile(): Plugin {
  return {
    name: 'lopez-local',
    enforce: 'post',
    generateBundle(_, bundle) {
      let css = '';
      for (const [name, f] of Object.entries(bundle))
        if (f.type === 'asset' && name.endsWith('.css')) {
          css += String(f.source);
          delete bundle[name];
        }
      const models = Object.fromEntries(
        ['personatges', 'mon', 'terres', 'girona', 'colla'].map((m) => [m, readFileSync(join(import.meta.dirname, `public/models/${m}.glb`), 'base64')]),
      );
      models.detalls = readFileSync(join(import.meta.dirname, 'public/textures/detalls.webp'), 'base64');
      const head = `document.head.append(Object.assign(document.createElement('style'),{textContent:${JSON.stringify(css)}}));globalThis.LOPEZ_MODELS=${JSON.stringify(models)};\n`;
      for (const f of Object.values(bundle)) if (f.type === 'chunk') f.code = head + f.code;
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [oneFile()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    target: 'es2022',
    outDir: 'local',
    chunkSizeWarningLimit: 6000,
    lib: { entry: 'src/main.ts', name: 'LopezSisters', formats: ['iife'], fileName: () => 'joc.js' },
  },
});
