import { defineConfig } from 'vite';

import { openingTrack, welcome } from './src/waypoint/welcome.ts';
import { recordURL } from './src/album/programme.ts';
import catalogue from './src/waypoint/performances.json' with {type:'json'};

const first = catalogue.tracks.find(s => s.number === openingTrack)!;

export default defineConfig({
  plugins: [{
    name: 'waypoint-platform',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace('<!-- boarding -->', () => welcome('platform'))
        .replace('OPENING_TRACK_URL', () => recordURL(first.number, first.checksum)),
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
