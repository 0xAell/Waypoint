/**
 * Commit a validated canvas tap on its own click. Touch browsers can
 * retarget the click that follows pointerup onto a newly opened dialog,
 * picking a record or pressing a second button under the same finger.
 * Clear an uncommitted tap if the browser suppressed the click.
 */
export function canvasTap(canvas: HTMLCanvasElement) {
  let pending: (() => void) | undefined;
  const clear = () => { pending = undefined; };
  canvas.addEventListener('pointerdown', clear, true);
  canvas.addEventListener('pointercancel', clear);
  canvas.addEventListener('click', e => {
    const action = pending;
    clear();
    if (e.button === 0) action?.();
  });
  return (action: () => void) => { pending = action; };
}
