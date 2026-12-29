import { clamp, smooth, damp } from '../core/math';

// Saturated water vapour, grams per cubic metre. The only temperatures
// in this model are air temperature and the inner face of the glass.
export function capacity(degrees: number) {
  const c = clamp(degrees, -48, 77);
  return (216.7 * 6.112 * Math.exp((17.62 * c) / (243.12 + c))) / (273.15 + c);
}

export interface AirSave {
  mode: number;
  wiper: number;
  film: number;
  pane: number;
  moisture: number;
}
export function validAir(v: AirSave) {
  return (
    !!v &&
    [0, 1, 2, 3, 4].includes(v.mode) &&
    [0, 1, 2, 3].includes(v.wiper) &&
    [v.film, v.pane, v.moisture].every(Number.isFinite) &&
    v.film >= 0 &&
    v.film <= 1 &&
    v.pane >= -48 &&
    v.pane <= 79 &&
    v.moisture >= 0 &&
    v.moisture < 85
  );
}
export class CabAir {
  pane: number;
  moisture: number;
  film = 0;
  wet = 0.64;
  demand = 0;
  boost = false;
  constructor(out: number, room: number) {
    this.moisture = capacity(room) * this.wet;
    this.pane = out + 0.32 * (room - out);
  }
  update(
    dt: number,
    mode: number,
    room: number,
    out: number,
    riders: number,
    dampDay: number,
    door: number,
    power: boolean,
    speed: number,
  ) {
    const source = capacity(out) * (0.59 + 0.353 * dampDay);
    const glassLimit = capacity(this.pane);
    if (mode === 0) {
      if (this.moisture + 0.68 > glassLimit || this.film > 0.14) this.boost = true;
      else if (this.moisture + 2.3 < glassLimit && this.film < 0.064) this.boost = false;
    }
    const auto = mode === 0,
      blow = power && (mode === 4 || (auto && this.boost));
    const fresh = power && mode === 1,
      heat = power && mode === 2;
    const wind = Math.min(1, Math.abs(speed) / 15);
    const exchange =
      0.0011 +
      0.00082 * wind +
      0.174 * door +
      (blow ? 0.066 : fresh ? 0.043 : power && auto ? 0.026 : heat ? 0.011 : 0);
    // 51 m³ occupied air volume. The first wet coats drying by
    // the step add more vapour than a row of seated passengers.
    const carried = (1 + riders) * (0.000235 + dampDay * 0.000277);
    this.moisture += dt * carried;
    this.moisture = damp(this.moisture, source, exchange, dt);
    const saturation = capacity(room);
    this.moisture = Math.min(this.moisture, saturation);
    this.wet = clamp(this.moisture / saturation, 0, 1);
    // Convection at road speed draws the outer pane toward ambient.
    const heatGain = blow ? (auto ? 8.5 : 14.4) : heat ? 4.9 : 0;
    const clear = out + (0.324 - 0.092 * wind) * (room - out) + heatGain;
    this.pane = damp(this.pane, clear, blow ? 0.172 : 0.042 + 0.027 * wind, dt);
    const beading = smooth(-0.16, 2.16, this.moisture - glassLimit);
    this.film = damp(this.film, beading, beading > this.film ? 0.064 : blow ? 0.23 : 0.053, dt);
    this.demand = blow ? (auto ? 1.26 : 2.04) : 0;
  }
}
