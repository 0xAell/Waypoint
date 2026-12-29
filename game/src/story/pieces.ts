/** The wrong order is also the order in which the inspector first sold
 * the slips. Use an honest permutation: there is no ambiguous rotation. */
export const backs = [4, 7, 5, 8, 1, 0, 2, 6, 3] as const;
const reassembled = () => backs.map((_, i) => i);
const valid = (n: unknown): n is number => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 9;

export class PrintRecord {
  visited = false;
  turned = false;
  invited = false;
  printed = false;
  reviewed = false;
  delivered = false;
  order: number[] = [...backs];
  moves = 0;

  constructor(raw: unknown = null, all = false, lens = false) {
    if (!raw || typeof raw !== 'object') return;
    const v = raw as Record<string, unknown>;
    this.visited = v.visited === true;
    if (!this.visited) return;
    this.invited = lens && v.invited === true;
    this.reviewed = this.invited && v.reviewed === true;
    this.delivered = this.reviewed && v.delivered === true;
    this.turned = all && v.turned === true;
    if (!this.turned) return;
    this.printed = v.printed === true;
    if (this.printed) this.order = reassembled();
    else if (Array.isArray(v.order) && v.order.length === 9 && v.order.every(valid) && new Set(v.order).size === 9)
      this.order = v.order.slice();
    if (Number.isSafeInteger(v.moves)) this.moves = Math.min(99999, Math.max(0, Number(v.moves)));
  }
  get placed() {
    return this.order.reduce((s, t, i) => s + Number(i === t), 0);
  }
  get ready() {
    return this.placed === backs.length;
  }
  swap(a: number, b: number) {
    if (!this.turned || this.printed || a === b || !valid(a) || !valid(b)) return false;
    [this.order[a], this.order[b]] = [this.order[b], this.order[a]];
    this.moves = Math.min(99999, this.moves + 1);
    return true;
  }
  suggest(from: number) {
    const i = valid(from) && this.order[from] !== from ? from : this.order.findIndex((a, i) => a !== i);
    return i < 0 ? undefined : ([i, this.order.indexOf(i)] as const);
  }
}
