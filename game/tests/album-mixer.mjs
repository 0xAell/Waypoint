import assert from 'node:assert/strict';
import { Faders, factoryMix, normaliseRide, Preferences } from '../src/core/preferences.ts';

const ctx = {
  currentTime: 1,
  createGain() {
    return {
      gain: {
        value: 0,
        setTargetAtTime(val) {
          this.value = val;
        },
      },
      connect(node) {
        this.to = node;
        return node;
      },
    };
  },
};
const sink = {};
const mix = factoryMix();
const f = new Faders(ctx, sink, mix);
const value = (node) => (node === sink ? 1 : node.gain.value * value(node.to));
const levels = () => [f.ambient, f.effects, f.speech, f.music, f.record].map(value);
assert.deepEqual(levels(), [1, 1, 1, 1, 1]);
f.recording(true);
assert.deepEqual(levels(), [0.2, 0.2, 0.2, 0, 1]);
mix.overall = 50;
mix.music = 50;
f.set(mix);
assert.deepEqual(levels(), [0.05, 0.05, 0.05, 0, 0.0625]);
mix.music = 0;
f.set(mix);
assert.equal(value(f.record), 0);
mix.music = 100;
f.set(mix);
f.recording(false);
assert.deepEqual(levels(), [0.25, 0.25, 0.25, 0.25, 0.25]);
mix.overall = 0;
f.set(mix);
assert.deepEqual(levels(), [0, 0, 0, 0, 0]);
const defaultRide = { song: 100, street: 20 };
assert.deepEqual(normaliseRide(null), defaultRide);
assert.deepEqual(normaliseRide({ song: '0', street: Infinity }), defaultRide);
assert.deepEqual(normaliseRide({ song: 101, street: -1 }), defaultRide);
assert.deepEqual(normaliseRide({ song: NaN, street: 0 }), { song: 100, street: 0 });
const storage = new Map();
globalThis.localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) };
const prefs = new Preferences();
prefs.display = () => {};
assert.deepEqual(prefs.ride, defaultRide);
Object.assign(prefs.ride, { song: 50, street: 0 });
prefs.save();
const read = new Preferences();
assert.deepEqual(read.ride, prefs.ride);
f.set(factoryMix());
f.balance(prefs.ride);
assert.deepEqual(levels(), [1, 1, 1, 1, 0.25]);
f.recording(true);
assert.deepEqual(levels(), [0, 0, 0, 0, 0.25]);
f.balance({ song: 0, street: 100 });
assert.deepEqual(levels(), [1, 1, 1, 0, 0]);
f.balance({ song: 50, street: 30 });
f.set({ ...factoryMix(), music: 50, effects: 50 });
assert.deepEqual(levels(), [0.3, 0.075, 0.3, 0, 0.0625]);
f.recording(false);
assert.deepEqual(levels(), [1, 0.25, 1, 0.25, 0.0625]);
f.set({ ...factoryMix(), overall: 0 });
f.balance(defaultRide);
assert.deepEqual(levels(), [0, 0, 0, 0, 0]);
console.log('Relative levels, stored listening mix and master mute');
console.log('Album mix • player levels respected, radio isolated, ambience restored');
