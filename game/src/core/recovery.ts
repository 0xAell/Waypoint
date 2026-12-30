/** Offer a way to stay with the music if a driver cannot restore 3D. */
export function offerListening(pane: HTMLElement) {
  if (new URLSearchParams(location.search).has('listen')) return;
  const link = document.createElement('a');
  link.href = '?listen';
  link.textContent = 'Listen without 3D';
  pane.append(link);
}

/** Hold the simulation and the input map through a mobile app switch
 * or GPU reset. The player can resume from the same place and time. */
export class GraphicsRecovery {
  private stopped = false;
  private timer = 0;
  private pane = document.getElementById('problem')!;
  private before?: HTMLElement;
  private covered: HTMLElement[] = [];
  private curtain?: HTMLDialogElement;

  get interrupted() {
    return this.stopped;
  }

  constructor(canvas: HTMLCanvasElement, suspend: () => void, restore: () => void) {
    // Install after Three's listener. Its internal GL objects must exist
    // again before the recovery draw touches the composer.
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (this.stopped) return;
      this.stopped = true;
      suspend();
      if (document.activeElement instanceof HTMLElement) this.before = document.activeElement;
      for (const el of document.body.children) {
        if (!(el instanceof HTMLElement) || el === this.pane || el.inert || el.tagName === 'SCRIPT') continue;
        el.inert = true;
        this.covered.push(el);
      }
      const title = document.createElement('strong');
      title.textContent = 'Waypoint';
      const status = document.createElement('p');
      status.textContent = 'Graphics interrupted. The shift is paused.';
      this.pane.replaceChildren(title, status);
      // A native modal sits above every ordinary z-index, even when it is
      // inert. Give the recovery UI the top layer until its first good frame.
      if (document.querySelector('dialog[open]')) {
        this.curtain = document.createElement('dialog');
        this.curtain.className = 'recovering';
        this.curtain.addEventListener('cancel', (event) => event.preventDefault());
        this.pane.after(this.curtain);
        this.curtain.append(this.pane);
        this.curtain.showModal();
      }
      this.pane.hidden = false;
      this.timer = window.setTimeout(() => this.offerReload(), 15000);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      if (!this.stopped) return;
      clearTimeout(this.timer);
      try {
        restore();
        if (canvas.getContext('webgl2')?.isContextLost()) throw Error('Graphics unavailable');
      } catch (error) {
        console.error(error);
        this.offerReload();
        return;
      }
      this.stopped = false;
      this.pane.hidden = true;
      this.pane.replaceChildren();
      if (this.curtain) {
        this.curtain.close();
        this.curtain.replaceWith(this.pane);
        this.curtain = undefined;
      }
      for (const el of this.covered) el.inert = false;
      this.covered.length = 0;
      this.before?.focus({ preventScroll: true });
      this.before = undefined;
    });
    // A focused reload button still accepts Return. Block shortcuts from
    // opening the journal or resuming the road before a frame is ready.
    addEventListener(
      'keydown',
      (e) => {
        if (this.stopped) e.stopImmediatePropagation();
      },
      true,
    );
  }

  private offerReload() {
    const p = this.pane.querySelector('p');
    if (!p || this.pane.querySelector('button')) return;
    p.textContent = 'Your graphics connection is still interrupted. You can wait or reload from your last save.';
    const button = document.createElement('button');
    button.className = 'btn primary';
    button.textContent = 'Reload from save';
    button.onclick = () => location.reload();
    this.pane.append(button);
    offerListening(this.pane);
  }
}
