// Distances are centimetres relative to the blue driver's cushion. Mirror
// trims are degrees of reflected field, independent of the driver's glance.
// Handheld portrait uses a stack of pedals and switches below the rim.
// Leave that space with either touch or a paired controller. Use the same
// optics for the moving cab, the previews and the numerical seat readout.
export const deckDrop = (width: number, height: number) =>
  height >= 531 && width <= 604 ? Math.min(1.69, Math.max(0.72, 1430 / height - 0.63)) : 0;
export function cabLens(width: number, height: number) {
  const drop = deckDrop(width, height);
  return drop ? Math.min(97.5, Math.max(94, 91 + drop * 4)) : width < height * 0.95 ? 87 : 76;
}
export const limits = {
  height: [-9, 11],
  depth: [-8, 12],
  aim: [-4, 4],
  field: [-17, 12],
  roadOut: [-5, 4],
  roadUp: [-6, 3],
  curbOut: [-5, 4],
  curbUp: [-6, 3],
} as const;
export type Axis = keyof typeof limits;
type Plan = Record<Axis, number>;
type Keeper = Pick<Storage, 'setItem'>;
type Reader = Pick<Storage, 'getItem'>;
const key = 'waypoint-cab-v1';
const valid = (axis: Axis, v: unknown) =>
  typeof v === 'number' && Number.isInteger(v) && v >= limits[axis][0] && v <= limits[axis][1];
export function readView(raw: unknown): Plan {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Partial<Plan>;
  const saved = {} as Plan;
  for (const axis of Object.keys(limits) as Axis[]) {
    const value = source[axis];
    saved[axis] = valid(axis, value) ? Number(value) : 0;
  }
  return saved;
}
export function saveView(data: Plan, store?: Keeper) {
  try {
    (store ?? localStorage).setItem(key, JSON.stringify(readView(data)));
    return true;
  } catch {
    return false;
  }
}
type Eye = { x: number; y: number; z: number };
export class CabFit {
  data: Plan;
  private point: Eye = { x: 0, y: 0, z: 0 };
  private reserve: Plan;
  constructor(
    store?: Reader,
    private readonly standard: Partial<Plan> = {},
  ) {
    try {
      const raw = (store ?? localStorage).getItem(key);
      this.data = readView(raw ? JSON.parse(raw) : standard);
    } catch {
      this.data = readView(standard);
    }
    this.reserve = { ...this.data };
  }
  start() {
    this.reserve = { ...this.data };
  }
  undo() {
    this.data = { ...this.reserve };
  }
  edit(axis: Axis, value: number) {
    if (Object.hasOwn(limits, axis) && valid(axis, value)) this.data[axis] = value;
  }
  reset() {
    this.data = readView(this.standard);
  }
  eye(base: Eye) {
    const p = this.point;
    p.x = base.x;
    p.y = base.y + this.data.height * 0.01;
    p.z = base.z + this.data.depth * 0.01;
    return p;
  }
  fov(standard: number) {
    return standard + this.data.field;
  }
  dip(standard: number) {
    return standard + this.data.height * 0.01 + 10 * Math.tan((this.data.aim * Math.PI) / 180);
  }
}
