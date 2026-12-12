import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export default defineConfig({ build: { rollupOptions: { input: ['index.html', 'admin/index.html'] } }, plugins: [react(), {
  name:'sk-offline-shell',
  enforce: 'post',
  generateBundle(_, bundle) {
    const assets=Object.keys(bundle).filter(name => !name.endsWith('.map') && !name.endsWith('.html')).sort();
    const version=createHash('sha256').update(assets.join('|')).digest('hex').slice(0,12);
    const worker=readFileSync(new URL('./public/sw.js',import.meta.url),'utf8')
      .replace('/* build-assets */ []',JSON.stringify(assets))
      .replace("'development'",JSON.stringify(version));
    this.emitFile({type:'asset',fileName:'sw.js',source:worker});
  },
}] });
