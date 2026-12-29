import { validAir, type AirSave } from './air';

export type MachineState = {
  measured: boolean;
  litres: number;
  retarded: number;
  brake: number;
  oil: number;
  rear: number;
  assisted: number;
  saloon: number;
  climate?: AirSave;
  retarder: number;
};
export const validMachine = (v: MachineState) =>
  !!v &&
  typeof v.measured === 'boolean' &&
  (v.climate === undefined || validAir(v.climate)) &&
  [v.litres, v.retarded, v.brake, v.oil, v.rear, v.assisted, v.saloon, v.retarder].every(
    (x) => Number.isFinite(x) && x >= -50 && x < 1e7,
  ) &&
  v.litres <= 20000 &&
  v.retarded >= 0 &&
  v.brake < 5000 &&
  v.oil < 1000 &&
  v.saloon < 150 &&
  Number.isInteger(v.assisted) &&
  v.assisted >= 0 &&
  v.assisted <= 2 &&
  v.litres >= 0 &&
  v.rear >= 0 &&
  v.rear <= 124 &&
  [0, 1, 2].includes(v.retarder);
