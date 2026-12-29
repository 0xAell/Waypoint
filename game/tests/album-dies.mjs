// Static guard for the 89 different destination stamps. The print check
// additionally rasterises the real dies and inspects their ink and margins.
import assert from 'node:assert/strict';
import notes from '../src/album/tickets/notes.json' with { type: 'json' };
import { dies } from '../src/album/tickets/dies.ts';
import { runningOrder } from '../src/album/sequence.ts';
assert.deepEqual(
  Object.keys(dies).map(Number),
  runningOrder.slice().sort((a, b) => a - b),
);
assert.deepEqual(Object.keys(notes), Object.keys(dies));
assert.equal(new Set(Object.values(notes)).size, runningOrder.length);
for (const line of Object.values(notes)) assert.ok(line.length >= 38 && line.length <= 98);
const paths = Object.values(dies);
assert.equal(new Set(paths).size, runningOrder.length);
for (const [n, line] of Object.entries(dies)) {
  assert.ok(line.length > 28 && /^M[0-9]/.test(line), n + ' requires a complete engraving');
  assert.ok(!/undefined|NaN|Infinity|[^0-9a-z., \-]/i.test(line), n);
}
console.log('Every playable place has an individual stamp');
