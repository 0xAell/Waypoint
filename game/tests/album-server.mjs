// Bundle a module for pure logic tests without opening a browser or a dev server.
import { build } from 'vite';
import { resolve } from 'node:path';
export const serveTests = async (fn) =>
  fn(async (name) => {
    const r = await build({
      logLevel: 'error',
      configFile: false,
      build: {
        write: false,
        minify: false,
        target: 'es2022',
        lib: { entry: resolve('src/album/' + name + '.ts'), formats: ['es'] },
      },
    });
    const c = (Array.isArray(r) ? r[0] : r).output.find((t) => t.type === 'chunk').code;
    return import('data:text/javascript;base64,' + Buffer.from(c).toString('base64'));
  });
