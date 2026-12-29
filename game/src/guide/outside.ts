import type { Entry, Point } from '../borough/addresses';

// Standing points, not centres of the objects. A seat or a lake is not walkable.
// Negative IDs never enter the address journal, which indexes parcels from zero.
export interface Walk extends Point {
  id: number;
  kind: 'walk';
  name: string;
  label: string;
  street: number;
  yaw: number;
  tip: string;
  tags: string;
}
export type Place = Entry | Walk;
const west = Math.PI / 2,
  east = -west;
const open = (
  n: number,
  name: string,
  street: number,
  x: number,
  z: number,
  yaw: number,
  label: string,
  tip: string,
  tags: string,
): Walk => ({ id: -n, kind: 'walk', name, street, x, z, yaw, label, tip, tags });
const chess = (n: number, st: string, x: number, z: number) =>
  open(
    n,
    st + ' St chess court',
    parseInt(st),
    x,
    z,
    east,
    'Chess',
    'Face east for a seat · Mate in one',
    'chess board game table seat challenge',
  );
const sculpture = (n: number, name: string, street: number, z: number, metal: string) =>
  open(n, name, street, 345, z, 0, 'Sculpture', 'Look north · ' + metal, 'sculpture garden public art');
export const walks: Walk[] = [
  chess(1, '97th', -122.24, -3116.468),
  chess(2, '69th', 332.76, -835.593),
  chess(3, '58th', 332.76, 118.482),
  sculpture(4, 'Cross Currents', 82, -1899.2, 'Bronze rings'),
  sculpture(5, 'September Fan', 71, -990.36, 'Folded metal'),
  open(
    6,
    'Conservatory Water',
    74,
    -64,
    -1206,
    west,
    'Boat pond',
    'Look west · Model yachts',
    'park water sail boat model yachts',
  ),
  open(
    7,
    'Reservoir overlook',
    89,
    -69,
    -2448,
    west,
    'Waterside',
    'Look west across the reservoir',
    'park water lake shore',
  ),
  open(8, 'The Pond', 60, -121, -97, west, 'Waterside', 'Look west over the water', 'park water lake shore'),
  open(
    9,
    'Engineers’ Gate',
    90,
    -24,
    -2520,
    west,
    'Park gate',
    'Look west along the path',
    'park 5 Fifth avenue entrance',
  ),
];
