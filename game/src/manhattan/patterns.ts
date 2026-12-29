import { services, type Service } from './line';

export const choices = ['local', 'rush', 'limited', 'request'] as const;
export type Pattern = (typeof choices)[number];
export const serviceName: Record<Pattern, string> = {
  local: 'Local',
  rush: 'Museum Rush',
  limited: 'Limited',
  request: 'By request',
};
export const isPattern = (v: unknown): v is Pattern => choices.some((k) => v === k);
export const indexOfService = (line: Service) => services.findIndex((b) => b.code === line.code);

// Every corridor retains its turns, termini and first departure.
// The limited bus is a separate pick, so the dispatcher, shelter,
// onboard timetable, recordings and saved seats see the same stops.
const lines = services.map((base) => {
  const calls = base.calls.filter(
    (p, i, list) =>
      !i ||
      i === list.length - 1 ||
      (p.uptown ? [61, 69, 75, 81, 88, 95] : [95, 89, 82, 76, 70, 64, 60]).includes(p.cross),
  );
  const limited: Service = {
    ...base,
    pattern: 'limited',
    calls,
    description: 'Same circuit, fewer stops. Longer stretches past the park and the museums.',
  };
  const rush: Service = {
    ...base,
    pattern: 'rush',
    description: 'Longer queues, a heavier bus and more time at busy stops. Leave room to brake.',
  };
  const request: Service = {
    ...base,
    pattern: 'request',
    description: 'Stop for waiting riders and stop requests. Pass empty stops when the run box says PASS.',
  };
  return { local: base, limited, rush, request };
});
export function patterned(base: Service, pattern: Pattern = 'local') {
  return lines[indexOfService(base)][pattern];
}
export function fromRecord(q: { code: string; pattern?: Pattern }) {
  const base = services.find((b) => b.code === q.code);
  if (base && (q.pattern === undefined || isPattern(q.pattern))) return patterned(base, q.pattern);
}
