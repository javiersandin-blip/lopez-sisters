import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Writes dist/sw.js with the exact list of files of this build, so the whole game works offline. */
function serviceWorker(): Plugin {
  let out = 'dist';
  return {
    name: 'lopez-sw',
    apply: 'build',
    configResolved(c) {
      out = join(c.root, c.build.outDir);
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (d: string) => {
        for (const f of readdirSync(d)) {
          const p = join(d, f);
          if (statSync(p).isDirectory()) walk(p);
          else if (f !== 'sw.js' && !f.startsWith('.') && !f.endsWith('.map')) files.push(p);
        }
      };
      walk(out);
      files.sort();
      const h = createHash('sha256');
      for (const f of files) h.update(relative(out, f)).update(readFileSync(f));
      const list = files.map((f) => `./${relative(out, f).split(sep).join('/')}`);
      const src = readFileSync(join(import.meta.dirname, 'tools/sw.js'), 'utf8');
      writeFileSync(join(out, 'sw.js'), src.replace('__VERSIO__', h.digest('hex').slice(0, 12)).replace('/*__FITXERS__*/[]', JSON.stringify(list)));
    },
  };
}

/** index.html opened from disk looks for the one-file version: from dist/ the paths are different. */
const fromDisk = (): Plugin => ({
  name: 'lopez-disc',
  apply: 'build',
  transformIndexHtml: (html) => html.replace("'./local/joc.js'", "'../local/joc.js'").replace("'./public/icons/", "'./icons/"),
});

export default defineConfig({
  base: './',
  plugins: [serviceWorker(), fromDisk()],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  server: { port: 5173 },
});
