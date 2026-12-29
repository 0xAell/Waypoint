import { lines } from './lines';
import { blankRun, finished, restoreRun } from '../news/editions';

/** All walking coordinates are metres. The last seat faces north (-Z). */
export type Spot = { x: number; z: number };
export type Task = 'echo' | 'pipe' | 'flock' | 'arms' | 'bulbs' | 'whales' | 'stew' | 'ray' | 'roll' | 'souvenirs';
export type Ending = 'land' | 'roam' | 'bridge';
export interface Neighbour extends Spot {
  id: string;
  name: string;
  job: string;
  title: string;
  colour: string;
  task: Task;
  keepsake: string;
  note: string;
}
export const cast: Neighbour[] = [
  {
    id: 'professor',
    name: 'Professor Tock',
    job: 'Clock surgeon',
    title: 'Knock twice',
    x: -5.8,
    z: 2.1,
    colour: '#ffcb66',
    task: 'echo',
    keepsake: 'Winding key',
    note: 'I found two heights scored on the doorframe. The top mark says “Dad”.',
  },
  {
    id: 'plumber',
    name: 'Gus Reed',
    job: 'Pipe fitter',
    title: 'The midnight loaf',
    x: 8.3,
    z: -2.1,
    colour: '#fa9069',
    task: 'pipe',
    keepsake: 'Brass washer',
    note: 'Postage to the bakery now costs a tablespoon of flour.',
  },
  {
    id: 'kappa',
    name: 'Kappa',
    job: 'Harbour master',
    title: 'A very small navy',
    x: -6.8,
    z: -8.8,
    colour: '#67e3df',
    task: 'flock',
    keepsake: 'Captain’s badge',
    note: 'They answer to Port, Starboard and Bite. Especially Bite.',
  },
  {
    id: 'officer',
    name: 'Officer Jac',
    job: 'Keeper of the pier',
    title: 'The lantern parade',
    x: 7.8,
    z: -17.7,
    colour: '#ffa66c',
    task: 'arms',
    keepsake: 'Marshal’s star',
    note: 'The crooked star comes from ticket number 884. Parking a boat on a hill.',
  },
  {
    id: 'mothman',
    name: 'Wick',
    job: 'Mothman · Lampwright',
    title: 'Nine little suns',
    x: -8.6,
    z: -22.8,
    colour: '#ffc975',
    task: 'bulbs',
    keepsake: 'Pocket star',
    note: 'On cloudy nights, Wick sends his mum a lighthouse by express post.',
  },
  {
    id: 'bigfoot',
    name: 'Dave',
    job: 'Bigfoot · Photographer',
    title: 'Whales in the rafters',
    x: 6.5,
    z: -29,
    colour: '#9bd8ff',
    task: 'whales',
    keepsake: 'Spare lens',
    note: 'Someone taped a picture of two very large ankles to the lost property board.',
  },
  {
    id: 'yaga',
    name: 'Baba Yaga',
    job: 'Soup kitchen proprietor',
    title: 'The runaway kitchen',
    x: -7,
    z: -38.5,
    colour: '#ff9a62',
    task: 'stew',
    keepsake: 'Wooden spoon',
    note: 'On the back of each bowl, a little map to the nearest warm house.',
  },
  {
    id: 'count',
    name: 'The Count',
    job: 'Ballroom custodian',
    title: 'Moonlight, redirected',
    x: 9.1,
    z: -43.4,
    colour: '#ffa1b0',
    task: 'ray',
    keepsake: 'Dance card',
    note: 'Every Tuesday at nine he sets two pairs of shoes on the floor.',
  },
  {
    id: 'horseman',
    name: 'The Horseman',
    job: 'Headless postman',
    title: 'Return to sender',
    x: -6.9,
    z: -50.2,
    colour: '#ffbf5c',
    task: 'roll',
    keepsake: 'Letter from tomorrow',
    note: 'The stamp shows a clockwork courier wearing a very large cap.',
  },
  {
    id: 'hermit',
    name: 'The Old Hermit',
    job: 'Driver no. 001',
    title: 'The stop we lost',
    x: 0,
    z: -57.6,
    colour: '#92ead6',
    task: 'souvenirs',
    keepsake: 'The first driver’s cap',
    note: 'There is a small feather tucked into the lining. It is the same colour as mine.',
  },
];
// The print shop has its own two keepsakes. Nina can never substitute for
// one of the neighbours needed to punch a ticket, even on a returning save.
export const nina = {
  id: 'nina',
  x: 7.18,
  z: -7.24,
  name: 'Nina Tock',
  job: 'Letterpress printer',
  colour: '#88e5c2',
};
export const pressCart = { x: 8.55, z: -6.47 };
export const townsfolk = [...cast, nina];
export const printerIndex = cast.length;
export const chapters = [
  {
    name: 'Clock Market',
    item: 'Clock',
    unlock: 'port',
    intro: 'first',
    from: 0,
    to: 3,
    destination: 'Harbour Gate',
    x: 0,
    z: -10,
    end: -13.5,
    stamp: 'The lost minute',
  },
  {
    name: 'Lantern Arcade',
    item: 'Lamp',
    unlock: 'beam',
    intro: 'second',
    from: 3,
    to: 6,
    destination: 'Pinewood Edge',
    x: 0,
    z: -30,
    end: -34.2,
    stamp: 'The light on the pier',
  },
  {
    name: 'Foundry Hill',
    item: 'Ticket',
    unlock: 'ticket',
    intro: 'third',
    from: 6,
    to: 11,
    destination: 'Central Station',
    x: 0,
    z: -51,
    end: -53.6,
    stamp: 'A ticket up the hill',
  },
];
export const chicks: Spot[] = [
  { x: 5.6, z: 1.6 },
  { x: 8.741, z: -10.6 },
  { x: -4.8, z: -4.7 },
];
export const fareStubs = [
  'Two fares',
  'High tide',
  'Lost property',
  'Crooked star',
  'Rafter repairs',
  'Ballroom',
  'Duty roster',
  'First run',
  'Coat lining',
];
export const clippings = [
  {
    x: -8.243,
    z: 5.37,
    name: 'A ticket punched twice',
    text: 'One adult, one city. The conductor charged the city half fare because it sat on somebody’s lap.',
  },
  {
    x: 11.7,
    z: -6.9,
    name: 'An unsent weather report',
    text: 'Rain at the harbour. Fine in the bakery. High tide expected in the luggage rack before dawn.',
  },
  {
    x: -11.7,
    z: -11.6,
    name: 'Lost property, 13 June',
    text: 'One school satchel, three left boots and a blue whale. The whale has claimed the satchel.',
  },
  {
    x: 11.8,
    z: -23.5,
    name: 'Two lines on an envelope',
    text: 'If the sea comes up the steps, wait by the ticket press. I’ll be the one with the crooked star.',
  },
  {
    x: -9.117,
    z: -29.1,
    name: 'An invoice from above',
    text: 'Rafter repairs, broken clock, six hundred tins of plankton. The calves have been teething.',
  },
  {
    x: 11.8,
    z: -36.8,
    name: 'A dance invitation',
    text: 'The ballroom is quite safe again. Please bring your own shoes and a towel.',
  },
  {
    x: -11.8,
    z: -44.7,
    name: 'A rather damp roster',
    text: 'Driver 001 clocked out at 00:13. Beneath that, in a different hand, the words “She opened the doors herself.”',
  },
  {
    x: 11.5,
    z: -51.4,
    name: 'The first timetable',
    text: 'The original route has two termini, Central and Alderwick. There is a drawing of a bridge where the times should be.',
  },
  {
    x: 7.8,
    z: -58,
    name: 'A note inside the lining',
    text: 'Pip, one day someone will ask where your bus goes. Take your time with the answer. Love, Nell.',
  },
];
export const endings = {
  land: {
    name: 'The first pavement',
    choice: 'Bring them ashore',
    detail: 'Alderwick settles beside the old quay.',
    label: 'Set Alderwick down by the sea.',
  },
  roam: {
    name: 'A town on wheels',
    choice: 'Keep travelling',
    detail: 'Every window opens onto a new city.',
    label: 'Give the town a new view every morning.',
  },
  bridge: {
    name: 'A door on both sides',
    choice: 'Build the bridge',
    detail: 'A little brass footbridge joins the road to the sea.',
    label: 'Keep the door open in both worlds.',
  },
};
export const arrival = (stage: number) => [4, -14.9, -35.7, -54.8][stage];
export const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

import { clearFlights, post, recoverFlights, type Run } from '../air/ratings';
import { PrintRecord } from './pieces';
import { writeProgress } from '../core/shelf';
import { storySlot as SAVE, readStorySlot } from './storage';
const bounded = (n: unknown, hi: number) => (Number.isSafeInteger(n) ? Math.max(0, Math.min(Number(n), hi)) : 0);
const array = (n: unknown) => (Array.isArray(n) ? n : []);
export const isEnd = (s: unknown): s is Ending => s === 'land' || s === 'roam' || s === 'bridge';

/** Story tickets persist independently of the arcade high score. Never
 * accept external strings as dialogue, destination indices or DOM text. */
// Save only keys from the shipped radio library. Earlier tickets didn't
// carry a listening history and should still round-trip byte for byte.
const catalogue = new Set(Object.entries(lines).flatMap(([id, cues]) => Object.keys(cues).map(key => id + '.' + key)));

export class Passage {
  records: string[] = [];

  remember(id: string, key: string) {
    const ref = id + '.' + key;
    if (!catalogue.has(ref) || this.records[0] === ref) return;
    this.records = [ref, ...this.records.filter(item => item !== ref)];
    if (this.boarded) this.save();
  }

  stage = 0;
  boarded = false;
  met = new Set<number>();
  served = new Set<number>();
  notes = new Set<number>();
  ends = new Set<Ending>();
  last?: Ending;
  arches = [0, 0, 0];
  /** Negative means no delivery. Finishing with zero stamps still earns a reply. */
  mail = [-1, -1, -1];
  sorties = clearFlights();
  luggage = [0, 0, 0];
  /** 0 is plain leather. Each chase unlocks a matching hat on row twelve. */
  costume = 0;
  /** On seat twelve, in Pip’s keeping, returned to Tock. */
  scarf: 0 | 1 | 2 = 0;
  /** Unseen, card, last page read, returned, saucer set. */
  reader = 0;
  /** One bit per stop on the working timetable. */
  calls = 0;
  /** Five folded notes on the mail boats. Independent of the air mail ledger. */
  letters = 0;
  /** 0 unvisited, 1 met Mrs Moss, 2–4 services completed. */
  halfFare = 0;
  /** Per edition. -1 unread, 0 opened, 1–4 correct rungs on file. */
  extra = blankRun();
  subscribers = 0;
  cutting = false;
  watered = false;
  press = new PrintRecord();
  safe = true;
  constructor(record?: unknown) {
    try {
      const o = (record === undefined ? JSON.parse(readStorySlot(SAVE) || 'null') : record) as Record<
        string,
        unknown
      > | null;
      if (!o || o.version !== 1) return;
      this.boarded = o.boarded === true;
      if (this.boarded) {
        this.records = [...new Set<string>(array(o.records).filter(r => typeof r === 'string' && catalogue.has(r)))];
        this.reader = bounded(o.reader, 4);
        if (Number(o.calls) <= 2047) this.calls = bounded(o.calls, 2047);
        this.halfFare = bounded(o.halfFare, 4);
        this.cutting = this.halfFare === 4 && o.cutting === true;
        this.watered = this.cutting && o.watered === true;
      }
      if (this.boarded && (o.scarf === 1 || o.scarf === 2)) this.scarf = o.scarf;
      for (let i = 0; i < cast.length; i++) {
        if (i > Math.min(9, this.stage * 3 + 2)) break;
        if (array(o.met).includes(i)) this.met.add(i);
        if (array(o.served).includes(i)) {
          this.served.add(i);
          this.met.add(i);
        }
        if (i % 3 === 2 && this.ready && this.stage < bounded(o.stage, 3)) this.stage++;
      }
      for (let i = 0; i < clippings.length; i++) if (array(o.notes).includes(i)) this.notes.add(i);
      if(this.boarded && Number(o.letters)<=31) {
        const reaches=[1,7,31,31][this.stage];
        this.letters=bounded(o.letters,31)&reaches;
      }
      // A receipt for each actual letterbox, with two addresses per stretch.
      if (this.boarded && Number.isInteger(o.subscribers) && Number(o.subscribers)<=63)
        this.subscribers=bounded(o.subscribers,63)&((1<<(this.stage*2))-1);
      if (this.boarded) this.extra = restoreRun(o.extra, this.stage);
      if (this.boarded) this.press = new PrintRecord(o.press, this.notes.size === clippings.length, this.served.has(5));
      if (this.served.has(9)) {
        for (const id of array(o.ends)) if (isEnd(id) && (id !== 'bridge' || this.all)) this.ends.add(id);
        if (isEnd(o.last) && this.ends.has(o.last)) this.last = o.last;
      }
      this.arches = this.arches.map((_, i) => (i < this.stage ? bounded(array(o.arches)[i], 3) : 0));
      this.luggage = this.luggage.map((_, i) =>
        i < this.stage || (i === this.stage && this.ready) ? bounded(array(o.luggage)[i], 3) : 0,
      );
      const costume = Number.isInteger(o.costume) && Number(o.costume) <= 3 ? bounded(o.costume, 3) : 0;
      if (this.scarf && this.luggage[costume - 1] === 3) this.costume = costume;
      if (this.served.has(5))
        this.mail = this.mail.map((_, i) => {
          const n = array(o.mail)[i];
          return Number.isInteger(n) && n >= 0 && n <= 13 ? n : -1;
        });
      this.sorties = recoverFlights(o.sorties, this.mail);
    } catch {
      this.safe = false;
    }
  }
  get all() {
    return this.served.size === cast.length;
  }
  get chapter() {
    return chapters[this.stage] as (typeof chapters)[number] | undefined;
  }
  get done() {
    return [0, 1, 2].filter((i) => this.served.has(i + this.stage * 3)).length;
  }
  get ready() {
    return this.stage < 3 && this.done >= 2;
  }
  get status() {
    if (this.last) return endings[this.last].name;
    if (!this.chapter) return 'Under the clock';
    return this.ready ? 'Drive to ' + this.chapter.destination : this.chapter.name + ' · ' + this.done + '/2';
  }
  complete(i: number) {
    if (!cast[i] || Math.floor(i / 3) > this.stage || this.served.has(i)) return false;
    this.met.add(i);
    this.served.add(i);
    this.save();
    return true;
  }
  arrive(hits: number) {
    if (!this.ready) return false;
    this.arches[this.stage++] = bounded(hits, 3);
    this.save();
    return true;
  }
  improveTrip(stage: number, hits: number) {
    if (!Number.isInteger(stage) || stage < 0 || stage >= this.stage) return;
    this.arches[stage] = Math.max(this.arches[stage], bounded(hits, 3));
    this.save();
  }
  ending(which: Ending) {
    if (!isEnd(which) || !this.served.has(9) || (which === 'bridge' && !this.all)) return false;
    this.last = which;
    this.ends.add(which);
    this.save();
    return true;
  }
  get pressCard() {
    return finished(this.extra) === 4;
  }
  get callCount() {
    let heard=0;
    for (let bits=this.calls;bits;bits >>>= 1)heard+=bits&1;
    return heard;
  }
  get postman() {
    return this.mail.every((n) => n >= 0);
  }
  get wings() {
    return this.luggage.every((n) => n === 3);
  }
  repack(i: number, found: number) {
    if (!Number.isInteger(i) || i < 0 || i > 2 || i > this.stage || (i === this.stage && !this.ready)) return;
    if (found <= this.luggage[i]) return;
    this.luggage[i] = Math.max(this.luggage[i], bounded(found, 3));
    this.save();
  }
  deliver(i: number, score: number, run?: Run) {
    if (
      !this.served.has(5) ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= 3 ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 13
    )
      return false;
    this.mail[i] = Math.max(this.mail[i], score);
    const improved = run ? post(this.sorties[i], run, score) : false;
    this.save();
    return improved;
  }
  reset() {
    this.mail = [-1, -1, -1];
    this.sorties = clearFlights();
    this.luggage = [0, 0, 0];
    this.stage = 0;
    this.boarded = false;
    this.records = [];
    this.scarf = 0;
    this.costume = 0;
    this.reader = 0;
    this.calls = 0;
    this.letters = 0;
    this.halfFare = 0;
    this.extra = blankRun();
    this.subscribers = 0;
    this.cutting = false;
    this.watered = false;
    this.press = new PrintRecord();
    this.served.clear();
    this.met.clear();
    this.ends.clear();
    this.notes.clear();
    this.last = undefined;
    this.arches = [0, 0, 0];
    this.save();
  }
  snapshot() {
    const { stage, boarded, met, served, notes, ends, last, arches, mail, luggage } = this;
    return {
      version: 1,
      stage,
      boarded,
      ...(this.records.length ? { records: [...this.records] } : {}),
      scarf: this.scarf,
      ...(this.costume ? { costume: this.costume } : {}),
      reader: this.reader,
      ...(this.letters ? { letters:this.letters } : {}),
      ...(this.subscribers ? { subscribers: this.subscribers } : {}),
      ...(this.calls ? { calls: this.calls } : {}),
      ...(this.extra.some((n) => n >= 0) ? { extra: [...this.extra] } : {}),
      ...(this.halfFare ? { halfFare: this.halfFare } : {}),
      ...(this.cutting ? { cutting: true } : {}),
      ...(this.watered ? { watered: true } : {}),
      press: { ...this.press, order: [...this.press.order] },
      met: [...met].sort((a, b) => a - b),
      served: [...served].sort((a, b) => a - b),
      notes: [...notes].sort((a, b) => a - b),
      ends: [...ends],
      ...(last ? { last } : {}),
      arches: [...arches],
      mail: [...mail],
      // Older slots contain only stamp counts. They still open unchanged.
      ...(this.sorties.some((pair) => pair.solo || pair.glide) ? { sorties: recoverFlights(this.sorties, mail) } : {}),
      luggage: [...luggage],
    };
  }
  save() {
    // Taking a look in Free Drive is reversible. A first piece of real
    // progress starts a shared story save, just as it does in the opening.
    if (
      this.scarf ||
      this.reader ||
      this.letters ||
      this.halfFare ||
      this.extra.some((n) => n >= 0) ||
      this.press.visited ||
      this.met.size ||
      this.notes.size ||
      this.served.size
    )
      this.boarded = true;
    try {
      writeProgress(SAVE, JSON.stringify(this.snapshot()));
      this.safe = true;
    } catch {
      this.safe = false;
    }
  }
}
