import { defineConfig } from 'vite';

import { departureCard } from './src/waypoint/terminus.ts';

export default defineConfig({
  plugins: [{
    name: 'waypoint-platform',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace('<!-- boarding -->', () => departureCard(undefined, undefined, '', 'station')),
    },
  }],
  base: './',
  // Eagerly discover all shared Three helpers before a fresh browser
  // loads the cab. Late optimization otherwise invalidates pending imports.
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/geometries/RoundedBoxGeometry.js',
      'three/examples/jsm/postprocessing/EffectComposer.js',
      'three/examples/jsm/postprocessing/Pass.js',
      'three/examples/jsm/postprocessing/RenderPass.js',
      'three/examples/jsm/postprocessing/UnrealBloomPass.js',
      'three/examples/jsm/utils/BufferGeometryUtils.js',
    ],
  },
  server: { port: 5183, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
