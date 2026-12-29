// Original test prose. Exercise a translation whose order changes mid-line,
// repeated stresses, two voices, word groups and offset seeking.
import assert from 'node:assert/strict';
import { readLight, still, columns } from '../src/album/reading.ts';
import { validCues } from '../src/album/programme.ts';
const native = {
  text: 'Front seat\n by the river',
  start: 90,
  end: 94,
  words: [
    { text: 'Front seat', start: 90.25, end: 91 },
    { text: 'by', start: 91, end: 91.4 },
    { text: 'the', start: 91.4, end: 91.9 },
    { text: 'river', start: 91.9, end: 93.627 },
  ],
};
const cue = {
  start: 0.9,
  end: 4.9,
  text: 'I took the long way home',
  focus: [
    [110, 362, 3, 6],
    [362, 418, 2, 3],
    [731, 981, 1, 2],
    [761, 1099, 5, 6],
    [1300, 1934, 0, 1],
    [2500, 4000, 0, 1],
  ],
};
const lit = (c, t) => readLight(c, c.start + t).key;
assert(validCues([native]));
assert(validCues([cue]));
// Very brief source intervals stay legible in the text without a one-frame
// flash. Keep both word positions, and keep the 40 ms boundary inclusive.
const tiny = {
  text: 'Early light returns',
  start: 122,
  end: 125,
  words: [
    { text: 'Early light', start: 122, end: 122.0199 },
    { text: 'returns', start: 122.02, end: 122.06 },
  ],
};
assert(validCues([tiny]));
assert.equal(lit(tiny, 0.01), '');
assert.equal(lit(tiny, 0.021), '2');
assert.equal(lit(tiny, 0.061), '');
assert.equal(lit(tiny, 0.005), '');
for (const [c, at, expected] of [
  [native, 0.231, ''],
  [native, 0.25, '0,1'],
  [native, 0.77, '0,1'],
  [native, 1, '2'],
  [native, 1.4, '3'],
  [native, 3.62, '4'],
  [native, 3.627, ''],
  [cue, 0, ''],
  [cue, 0.11, '3,4,5'],
  [cue, 0.36199, '3,4,5'],
  [cue, 0.362, '2'],
  [cue, 0.731, '1'],
  [cue, 0.761, '1,5'],
  [cue, 0.981, '5'],
  [cue, 1.12, ''],
  [cue, 1.3, '0'],
  [cue, 1.934, ''],
  [cue, 2.724, '0'],
  [cue, 4, ''],
  [cue, 0.111, '3,4,5'],
]) {
  assert.equal(lit(c, at), expected, 'at ' + at);
  if (c === cue) assert.equal(lit({ ...c, start: 1.15, end: 5.15 }, at), expected, 'adjusted at ' + at);
}
assert.equal(readLight(null, 44), still);
assert.equal(readLight({ text: 'No times', start: 3, end: 7 }, 6), still);
assert.equal(readLight(cue, 1.23), readLight(cue, 1.212), 'reuse warm groups');
assert.equal(readLight(native, NaN), still);
assert.deepEqual(columns('Longhouse station\nRed siding', ['Long', 'house station', 'Red siding']), [
  [0],
  [0, 1],
  [2, 3],
]);
assert.deepEqual(columns('South   Ferry\n1 2 3', ['South Ferry', '1 2', '3']), [[0, 1], [2, 3], [4]]);
for (const focus of [
  [],
  {},
  false,
  [[0, 0, 0, 1]],
  [[1, 2, -1, 2]],
  [[1, 2, 1, 7]],
  [[100, 5000, 1, 2]],
  [[0, 10, 2, 1]],
  [[0, 15, 2, 2]],
  [[0.5, 1, 0, 1]],
  [
    [1, 3, 1, 2],
    [0, 2, 0, 1],
  ],
  [[1, 2, 3, 4, 5]],
  [[1, 2, 0]],
  [[0, 1, '0', 1]],
  [[0, 1, 0, NaN]],
  [[1, 2, 0, 1], null],
])
  assert(!validCues([{ ...cue, focus }]));
for (const words of [
  false,
  [],
  ['front'],
  [{ start: 90, end: 91, text: 'road' }],
  [{ text: native.text, start: 86, end: 91 }],
])
  assert(!validCues([{ ...native, words }]));
assert(!validCues([{ ...native, focus: [[0, 20, 0, 1]] }]));
console.log(
  'Reading lights · phrase direction, overlapping anchors, repeats, two voices, seeks, wraps and input checks passed',
);
