/** Use the actual, responsive button positions. Direction keys follow
 * the displayed rows, while the two shoulders always follow tab order.
 * The latter can reach overlapping pins and moving pieces on the table. */
export type Direction = 'left' | 'right' | 'up' | 'down';
const candidate =
  'button:not(:disabled),.night-shelf select:not(:disabled),.night-mix select:not(:disabled),input:not([type=hidden]):not(:disabled),a[href],[role="button"][tabindex="0"],[data-pad][tabindex="0"]';
export function canVisit(element: HTMLElement, scope: HTMLElement) {
  if (!scope.contains(element) || element.closest('[hidden],[inert],:disabled,[aria-hidden=true]')) return false;
  if (!element.matches(candidate) || element.matches('[data-hold],.leap,.joystick')) return false;
  if (!element.getClientRects().length) return false;
  const style = getComputedStyle(element);
  return style.visibility === 'visible' && style.display !== 'none';
}
export function items(scope: HTMLElement) {
  return Array.from(scope.querySelectorAll<HTMLElement>(candidate)).filter((el) => canVisit(el, scope));
}
export function current(scope: HTMLElement) {
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body && canVisit(active, scope) ? active : undefined;
}
export function visit(el?: HTMLElement) {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
}
export function initial(scope: HTMLElement, preferred: string) {
  const choices = items(scope);
  for (const option of preferred.split('|')) {
    if (!option) continue;
    const found = choices.find((el) => el.matches(option));
    if (found) return found;
  }
  return choices[0];
}
export function cycle(scope: HTMLElement, forward: boolean) {
  const all = items(scope);
  if (!all.length) return;
  const at = all.indexOf(document.activeElement as HTMLElement);
  visit(all[at === -1 ? (forward ? 0 : all.length - 1) : (at + (forward ? 1 : -1) + all.length) % all.length]);
}

export function point(scope: HTMLElement, direction: Direction, preferred: string) {
  const from = current(scope);
  if (!from) {
    visit(initial(scope, preferred));
    return;
  }
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const rect = from.getBoundingClientRect();
  const axes = (r: DOMRect) =>
    horizontal
      ? [(r.left + r.right) * 0.5, (r.top + r.bottom) * 0.5, r.width * 0.5, r.height * 0.5]
      : [(r.top + r.bottom) * 0.5, (r.left + r.right) * 0.5, r.height * 0.5, r.width * 0.5];
  const [u, v, du, dv] = axes(rect);
  let next: HTMLElement | undefined,
    best = Infinity;
  for (const el of items(scope)) {
    if (el === from) continue;
    const [x, y, dx, dy] = axes(el.getBoundingClientRect());
    const ahead = sign * (x - u);
    if (ahead < 2.5) continue;
    const side = Math.abs(y - v);
    // Wide rows should score well from both edges. A control on the
    // next line must not steal a sideways move to a sibling.
    const line = Math.max(0, side - dv - dy + 2);
    const offset = Math.max(0, ahead - du - dx);
    const cost = offset + ahead * 0.33 + side * 0.61 + line * 2.58 + ((line * line) / (16 + ahead)) * 1.3;
    if (cost < best) {
      best = cost;
      next = el;
    }
  }
  if (next) visit(next);
}

export function scrollReading(scope: HTMLElement, amount: number) {
  let box: HTMLElement | null = scope.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  while (box && box !== scope) {
    if (box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY)) break;
    box = box.parentElement;
  }
  if (!box || box === scope)
    box =
      Array.from(
        scope.querySelectorAll<HTMLElement>(
          '.bindings-sheet,.case-page,.pages,.book-page,.folio,.read-copy,.scroll-copy,.timetable,.book-inner,.report-sheet,.conversation,.letter,.last',
        ),
      ).find((el) => el.scrollHeight > el.clientHeight + 1) ?? scope;
  box.scrollTop += amount;
}
