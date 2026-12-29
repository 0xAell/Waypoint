import * as T from 'three';
import { smooth, lerp } from '../core/math';
import type { Sky } from '../world/sky';
import { shaftMesh } from '../elsewhere/scattering';

const phi = (40.78 * Math.PI) / 180,
  tilt = (29 * Math.PI) / 180;
const east = Math.cos(tilt),
  north = Math.sin(tilt);
const grey = new T.Color('#9ba8b3');
const amber = new T.Color('#f49970');
const lowBlue = new T.Color('#8296b3');

/** Clockwork for the local sky. Everything, including a returning cloud
 * bank, can be reconstructed from a saved departure and the road clock.
 * Each dispatch is a season and a piece of a day, not a full year. */
export class Forecast {
  readonly solar = new T.Vector3();
  skyIndex = 0;
  cloud = 0;
  precip = 0;
  seconds = 0;
  progress = 1;
  private phase = 0;
  private departure = 15;
  start(index: number, clock: number, seed: number) {
    this.skyIndex = index;
    this.departure = clock / 3600;
    this.phase = Math.imul(seed, 0x89261e4d) / 2147483648;
    this.advance(0);
  }
  advance(t: number) {
    const mode = this.skyIndex,
      p = this.phase;
    const storm = mode === 1,
      night = mode === 2,
      cold = mode === 3;
    const h = this.departure + Math.min(t / 3600, 1.75);
    const bank =
      0.5 +
      0.224 * Math.sin(t * 0.031 + 6 * p) +
      0.19 * Math.cos(0.014 * t - 14 * p) +
      0.083 * Math.cos(t * 0.064 + 35 * p);
    this.cloud = storm ? 0.39 + 0.54 * bank : cold ? 0.225 + 0.62 * bank : 0.035 + 0.57 * bank;
    this.seconds = t + 2417 * p;
    this.precip = storm ? 0.22 + 0.78 * smooth(0.075, 0.87, bank) : cold ? 0.15 + 0.83 * smooth(0.11, 0.85, bank) : 0;
    // Equinoctial fall, a low winter morning, or a gibbous moon in the east.
    const decl = ((cold ? -23 : night ? 13 : 2) * Math.PI) / 180;
    const ha = ((h - (cold ? 11.93 : night ? 24.87 : 12.95)) * Math.PI) / 12;
    const x = -Math.cos(decl) * Math.sin(ha);
    const z = Math.cos(phi) * Math.sin(decl) - Math.sin(phi) * Math.cos(decl) * Math.cos(ha);
    const y = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha);
    this.solar.set(east * x - north * z, Math.max(0.12, y), -north * x - east * z).normalize();
    this.progress = night ? 0.29 : storm ? lerp(0.886, 0.718, smooth(18.1, 19.84, h)) : cold ? 0.948 : 1;
  }
}

/** Keeping one direction across the dome, the shadow map, light shafts
 * and wet roofs makes the crossing from building shade into sun readable. */
export class Skylight {
  readonly u;
  readonly shafts;
  private possible = false;
  constructor(private sky: Sky) {
    const { uniforms: v } = sky;
    v.city.value = 1;
    this.u = {
      field: v.field,
      solar: { value: new T.Vector3() },
      focus: { value: new T.Vector3() },
      dark: { value: 0 },
      storm: { value: 0 },
      seconds: v.time,
      cloud: v.bank,
      glowTint: { value: new T.Color() },
    };
    this.shafts = shaftMesh(this.u, 1.16);
    this.shafts.name = 'Sun shafts · Fifth Avenue';
  }
  update(f: Forecast, point: T.Vector3, small: boolean, reduced: boolean) {
    const sky = this.sky,
      mode = f.skyIndex,
      rain = mode === 1,
      lunar = mode === 2,
      cold = mode === 3;
    const { sun, hemi, fog, uniforms: v } = sky;
    const bank = f.cloud,
      dir = f.solar;
    sky.update(0, f.progress, point);
    v.time.value = reduced ? 0 : f.seconds;
    v.bank.value = bank;
    sun.position.copy(point).addScaledVector(dir, 130);
    (lunar ? v.moonDir : v.sunDir).value.copy(dir);
    if (!lunar) v.moonDir.value.set(-dir.x, -0.26, -dir.z).normalize();
    if (lunar) v.sunDir.value.set(-dir.x, -0.19, -dir.z).normalize();
    if (mode === 0) {
      const late = 1 - smooth(0.17, 0.64, dir.y);
      hemi.intensity = 1.83 + 0.14 * bank;
      hemi.groundColor.set('#a29281');
      sun.color.set('#fff5d9').lerp(amber, late * 0.39);
      sun.intensity = (3.23 - 0.34 * late) * (1 - 0.59 * bank);
      fog.color
        .set('#b6cbd9')
        .lerp(amber, late * 0.18)
        .lerp(grey, bank * 0.34);
      fog.density = 0.00362 + bank * 0.00138;
      v.horizon.value.set('#ffe4c2').lerp(grey, bank * 0.55);
      v.zenith.value.set('#4074aa').lerp(lowBlue, bank * 0.52);
    } else if (rain) {
      sun.intensity *= 1.06 - 0.52 * bank;
      fog.density += 0.00164 * f.precip;
      hemi.intensity += 0.12;
      v.horizon.value.lerp(lowBlue, bank * 0.23);
      v.zenith.value.lerp(lowBlue, bank * 0.29);
      v.stars.value = 0;
    } else if (lunar) {
      sun.intensity *= 1.28 - 0.4 * bank;
      fog.density *= 0.84 + 0.35 * bank;
      v.stars.value = 0.79 - 0.61 * bank;
    } else if (cold) {
      v.horizon.value.set('#f8d4b7').lerp(grey, bank * 0.73);
      v.zenith.value.set('#6685a9').lerp(grey, bank * 0.79);
      sun.color.set('#ffdeb2');
      sun.intensity = 2.64 - 2.12 * bank;
      hemi.color.set('#c6dbf5');
      hemi.groundColor.set('#b9b9c5');
      hemi.intensity = 1.63;
      fog.color.set('#bfcede').lerp(grey, 0.39 * bank);
      fog.density = 0.0049 + f.precip * 0.003;
    }
    if (small) fog.density = Math.max(fog.density, 0.0054);
    this.u.solar.value.copy(dir);
    this.u.focus.value.copy(point);
    this.u.dark.value = sky.night;
    this.u.storm.value = f.precip;
    this.u.glowTint.value.copy(sun.color);
    this.possible = !small && bank < 0.92;
  }
  prepare(shadows: boolean) {
    this.shafts.visible = this.possible && shadows;
  }
}
