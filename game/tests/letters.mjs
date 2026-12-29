import assert from 'node:assert/strict';
import { TypeCase, issues, blankRun, restoreRun, finished } from '../src/news/editions.ts';

assert.deepEqual(restoreRun([0, -2, {}, '3'], 3), [0, -1, -1, -1]);
assert.deepEqual(restoreRun([4, 3, 1, 2], 1), [4, 3, -1, -1]);
assert.deepEqual(restoreRun([NaN, 1.9, 5, 0, 4], 3), [-1, -1, -1, 0]);
assert.deepEqual(restoreRun({}, 3), blankRun());
const partial = new TypeCase(blankRun());
for (const n of [-1, 1, 2, Infinity, 0.5, NaN]) assert(!partial.open(n, 0));
assert.deepEqual(partial.run, blankRun());
assert(partial.open(0, 0));
assert.deepEqual(partial.run, [0, -1, -1, -1]);
let checked = 0;
for (const issue of [2, 0, 3, 1]) {
  const { ladder } = issues[issue];
  for (let step = 0; step < ladder.length; step++) {
    const puzzle = new TypeCase(restoreRun(partial.run, 3));
    assert(puzzle.open(issue, 3));
    assert.equal(puzzle.step, step);
    const [correct, , tray] = puzzle.clue;
    assert.equal(new Set(tray).size, 5);
    assert(tray.split('').every((l) => !puzzle.word.includes(l)));
    assert.equal([...puzzle.word].filter((l, k) => correct[k] !== l).length, 1);
    const spot = puzzle.which,
      key = puzzle.change;
    assert(spot >= 0 && key >= 0);
    for (const argument of [4, 1.5, -1, NaN]) assert.equal(puzzle.choose('spot', argument), 'skip');
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++) {
        // Try every pair, both orders. A wrong answer can never clear a
        // set word or damage another issue's progress.
        for (const forward of [true, false]) {
          const t = new TypeCase(puzzle.run.slice());
          assert(t.open(issue, 3));
          assert.equal(forward ? t.choose('spot', i) : t.choose('key', j), 'placed');
          const result = forward ? t.choose('key', j) : t.choose('spot', i);
          if (i === spot && j === key) {
            assert(['set', 'done', 'all'].includes(result));
            assert.equal(t.word, correct);
            assert.equal(t.step, step + 1);
          } else {
            assert.equal(result, 'miss');
            assert.deepEqual(t.run, puzzle.run);
            assert.equal(t.choose('hint'), 'hint');
            assert.equal(t.choose('hint'), 'hint');
            assert.equal(t.hint, 2);
          }
          checked++;
        }
      }
    partial.open(issue, 3);
    partial.choose('key', key);
    assert.equal(partial.choose('spot', spot), step < 3 ? 'set' : issue === 1 ? 'all' : 'done');
  }
  assert.equal(partial.choose('spot', 0), 'skip');
}
assert.equal(finished(partial.run), 4);
console.log(checked + ' letter pairs · four editions · no lost progress on a miss or reload');
