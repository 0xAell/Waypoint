/** Extra!  Every back number stays available.  A reader who finds row
 * three at the terminus can still do the entire run in one sitting. */
export interface Edition {
  district: string;
  cue: string;
  headline: string;
  copy: string;
  ad: string;
  start: string;
  // The answer, the clue and five letters from the type case.
  ladder: [string, string, string][];
}
export const issues: Edition[] = [
  {
    district: 'Clock Market',
    cue: 'minute',
    headline: 'A minute goes missing',
    copy: 'At eleven fifty-nine the market clock struck twelve. The baker, still holding a match to his birthday candles, would like the minute back.',
    ad: 'FOUND • Sixty seconds in a paper bag. Enquire at the clock.',
    start: 'TICK',
    ladder: [
      ['TOCK', 'What follows a tick on the clock?', 'OASBL'],
      ['ROCK', 'A stone big enough to sink a boat', 'JFLWR'],
      ['DOCK', 'Where a ship ties up', 'VGDNL'],
      ['DECK', 'The floor of a ship', 'RITUE'],
    ],
  },
  {
    district: 'Lantern Arcade',
    cue: 'reporter',
    headline: 'Light seen at sea',
    copy: 'The lighthouse keeper counted one more light than usual last night. It surfaced twice for air and winked out somewhere west of the tea rooms.',
    ad: 'WANTED • A long tape measure. Must work under water.',
    start: 'LAMP',
    ladder: [
      ['LIMP', 'How you walk with a sore foot', 'EFION'],
      ['LIME', 'A green cousin of the lemon', 'RECKS'],
      ['LINE', 'Something to fish with, or ride on', 'BSDTN'],
      ['MINE', 'Where a miner works', 'MVZRK'],
    ],
  },
  {
    district: 'Foundry Hill',
    cue: 'foundry',
    headline: 'Iron teapot walks out',
    copy: 'A house on the hill has followed the milkman home. Residents say it was a teapot when it left the foundry. The cream is on the step.',
    ad: 'TO LET • One furnished kitchen. Address varies with the wind.',
    start: 'COAL',
    ladder: [
      ['COAT', 'It has sleeves and keeps the rain off', 'DKRTS'],
      ['BOAT', 'A small craft on the harbour', 'SBHNV'],
      ['BOAR', 'A wild pig with tusks', 'LEVRF'],
      ['SOAR', 'To fly high above the rooftops', 'YKPSG'],
    ],
  },
  {
    district: 'Alderwick Station',
    cue: 'lunch',
    headline: 'Letter due at dawn',
    copy: 'A letter addressed to “Whoever still waits” came back to the station for the thirteenth time. This morning, someone has put the kettle on.',
    ad: 'NOTICE • The last bus will wait for the first cup of tea.',
    start: 'POST',
    ladder: [
      ['COST', 'The price of a ride', 'VJCML'],
      ['MOST', 'More than all the others', 'NMBLE'],
      ['MIST', 'A cloud at ground level', 'ECGAI'],
      ['MAST', 'The pole that carries a sail', 'ANFEP'],
    ],
  },
];

export const extra = {
  headline: 'Pip takes night desk',
  copy: 'Pip, the only reader to finish all four puzzles on the same bus, has joined the staff. The editor will go home early for the first time in thirteen years.',
  ad: 'STOP PRESS • One pencil, slightly chewed, changes hands.',
};

export const blankRun = () => [-1, -1, -1, -1];
export function restoreRun(value: unknown, stage: number) {
  return blankRun().map((_, n) => {
    const v = Array.isArray(value) ? value[n] : null;
    return n <= stage && Number.isInteger(v) && v >= 0 && v <= issues[n].ladder.length ? v : -1;
  });
}
export const finished = (run: number[]) =>
  issues.reduce((sum, { ladder }, i) => sum + Number(run[i] === ladder.length), 0);

export type Result = 'placed' | 'set' | 'miss' | 'hint' | 'done' | 'all' | 'skip';

/** Pick a letter in the word and a replacement, in either order. The
 * paper only remembers set type. No penalty, countdown or lost work. */
export class TypeCase {
  issue = 0;
  spot = -1;
  key = -1;
  misses = 0;
  hint = 0;
  mistake = '';
  readonly run: number[];
  constructor(run: number[]) {
    this.run = run;
  }
  get paper() {
    return issues[this.issue];
  }
  get step() {
    return Math.max(0, this.run[this.issue]);
  }
  get word() {
    return this.paper.ladder[this.step - 1]?.[0] ?? this.paper.start;
  }
  get clue(): [string, string, string] | undefined {
    return this.paper.ladder[this.step];
  }
  get which() {
    const answer = this.clue?.[0];
    return answer ? [...this.word].findIndex((l, i) => answer[i] !== l) : -1;
  }
  get change() {
    return this.clue?.[2].indexOf(this.clue[0][this.which]) ?? -1;
  }
  open(n: number, stage: number) {
    if (!Number.isInteger(n) || n < 0 || n > stage || !issues[n]) return false;
    this.issue = n;
    this.run[n] = this.step;
    this.clear();
    return true;
  }
  private clear() {
    this.spot = this.key = -1;
    this.hint = this.misses = 0;
    this.mistake = '';
  }
  choose(kind: string, index = -1): Result {
    const clue = this.clue;
    if (!clue) return 'skip';
    if (kind === 'hint') {
      this.hint = Math.min(2, this.hint + 1);
      this.spot = this.key = -1;
      this.mistake = '';
      return 'hint';
    }
    if (!Number.isInteger(index) || index < 0) return 'skip';
    if (kind === 'spot' && index < this.word.length) this.spot = this.spot === index ? -1 : index;
    else if (kind === 'key' && index < clue[2].length) this.key = this.key === index ? -1 : index;
    else return 'skip';
    this.mistake = '';
    if (this.spot < 0 || this.key < 0) return 'placed';
    const word = [...this.word];
    word[this.spot] = clue[2][this.key];
    const test = word.join('');
    if (test !== clue[0]) {
      this.mistake = test;
      this.spot = this.key = -1;
      if (++this.misses >= 3) this.hint = Math.max(1, this.hint);
      return 'miss';
    }
    this.run[this.issue] = this.step + 1;
    this.clear();
    return this.clue ? 'set' : finished(this.run) === issues.length ? 'all' : 'done';
  }
}
