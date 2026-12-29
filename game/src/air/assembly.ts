// Idle time in the post office belongs to the player. Spend it on one
// small part at a time. Choosing a route at any point, including directly
// from the keyboard, completes the same assembly on the spot.
export function finish<T>(parts: Generator<void, T>) {
  let step = parts.next();
  while (!step.done) step = parts.next();
  return step.value;
}

export function firstFlight<T extends { route(i: number): Generator<void> }>(assemble: () => Generator<void, T>) {
  let draft: Generator<void, T> | undefined;
  let ready: T | undefined;
  let scheduled = false, collected = false;
  let nextRoute: Generator<void> | undefined;
  let recommended = 0;
  function build() {
    scheduled = false;
    // Leave partial work on the bench while the player is back in town.
    if (collected || !document.querySelector('.folio.airmail .air-ticket')) return;
    if (draft) {
      const next = draft.next();
      if (next.done) {
        ready = next.value;
        draft = undefined;
        nextRoute = ready.route(recommended);
      }
    } else if (nextRoute?.next().done) nextRoute = undefined;
    prepare(recommended);
  }
  function prepare(route: number) {
    if (collected || scheduled || (ready && !nextRoute) || typeof window === 'undefined') return;
    recommended = route;
    if (!ready) draft ??= assemble();
    scheduled = true;
    if (typeof requestIdleCallback === 'function') requestIdleCallback(build, { timeout: 115 });
    else requestAnimationFrame(() => window.setTimeout(build, 0));
  }
  function take() {
    const result = ready ?? finish(draft ?? assemble());
    draft = ready = nextRoute = undefined;
    collected = true;
    return result;
  }
  return { take, prepare };
}
