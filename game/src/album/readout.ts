import { still, type Light } from './reading';

/** Change text once per line. A changing colour is deliberately silent in
 * the accessibility tree. The line also stays continuous for copy/paste. */
export class Readout {
  private label = '';
  private spans: HTMLElement[] = [];
  private lit = still;
  paint(row: HTMLElement, text: string, light: Light) {
    if (text !== this.label) {
      this.spans = [];
      this.lit = still;
      this.label = text;
      const bits = text.split(/(\s+)/).map((part) => {
        if (!part || /\s/.test(part)) return part;
        const word = document.createElement('span');
        word.textContent = part;
        this.spans.push(word);
        return word;
      });
      row.replaceChildren(...bits);
      row.hidden = !text;
    }
    if (this.lit === light) return;
    for (const k of this.lit.tokens) if (!light.tokens.has(k)) this.spans[k]?.classList.remove('nr-warm');
    for (const k of light.tokens) if (!this.lit.tokens.has(k)) this.spans[k]?.classList.add('nr-warm');
    this.lit = light;
  }
}
