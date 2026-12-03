// Bundle our CommonJS controllers while leaving pinned dependencies to Deno's npm loader.
const { build } = require('esbuild');
const { builtinModules } = require('node:module');
const path = require('node:path');
const lock = require('../../package-lock.json');
const root = path.resolve(__dirname, '../..');

build({
  absWorkingDir: root,
  entryPoints: ['src/app.js'],
  outfile: '../supabase/functions/sk-api/app.mjs',
  bundle: true, platform: 'node', format: 'esm', target: 'es2022',
  banner: { js: '// Generated from sk-backend/src by npm run build:edge.' },
  plugins: [{
    name: 'deno-dependencies',
    setup(builder) {
      builder.onResolve({ filter: /^\.\/mysql$/ }, () => ({ path: 'unused-mysql', namespace: 'empty' }));
      builder.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: 'module.exports = {};' }));
      builder.onResolve({ filter: /^[^./]/ }, ({ path: id, namespace }) => {
        if (namespace === 'dependency') return { path: id, external: true };
        return { path: id, namespace: 'dependency' };
      });
      builder.onLoad({ filter: /.*/, namespace: 'dependency' }, ({ path: id }) => {
        const builtin = id.replace(/^node:/, '');
        const spec = builtinModules.includes(builtin) ? 'node:' + builtin : 'npm:' + id + '@' + lock.packages['node_modules/' + id].version;
        return { contents: 'import dep from ' + JSON.stringify(spec) + '; module.exports = dep;' };
      });
    },
  }],
}).catch(() => { process.exitCode = 1; });
