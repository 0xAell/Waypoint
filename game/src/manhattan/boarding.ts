import type { Duty } from './duty';

// The numbered routes have their own fare, ramp and air-brake instructions.
// On the through service, the driver needs just one indication per dwell.
export function doorLine(d: Duty) {
  if (!d.circulate || d.relief.operating || d.operation.detailed || d.deskText) return;
  if (d.status === 'closing') return 'CLOSING';
  const wells = d.model.stepwells;
  if (d.status === 'curb') {
    if (!wells.frontTarget) return 'CLOSING';
    if (!wells.settled) return 'OPENING';
    if (!d.relief.needsStop && !d.foot.crossingStep) return 'CLOSE DOORS';
    return;
  }
  if (d.status === 'loading') {
    if (d.lockedStep) return d.gear.warning ? 'LOW AIR' : 'OPEN DOORS';
    if (d.queued) return 'CLOSE SET';
    if (!wells.settled) return 'OPENING';
    if (!d.operation.canClose || d.foot.crossingStep) return 'BOARDING';
    const early = d.holdUntil;
    return early ? `HOLD ${early} S` : 'CLOSE DOORS';
  }
  if (d.status !== 'parked' && d.status !== 'approach') return;
  if (Math.abs(d.bus.v) > 0.115 || d.rolling || !d.gap.can) return;
  if (!d.voyage.moored) return 'DRAINING';
  if (d.gear.warning || d.gear.spring) return 'LOW AIR';
  return 'OPEN DOORS';
}

export function doorKey(line?: string) {
  return line === 'OPEN DOORS' || line === 'CLOSE DOORS';
}
