type Ink = CanvasRenderingContext2D;
type Line = { text: string; voice: number };
export type Layout = { rows: Line[]; size: number; leading: number };

export function captionFont(size: number) {
  return `${size > 100 ? 500 : 600} ${size}px "Barlow Condensed", sans-serif`;
}

// A hard return marks simultaneous voices. Work inside each voice separately.
// First find the minimum number of rows, then move words back across the
// breaks to avoid a single, stranded word without changing their order.
export function wrap(g: Ink, paragraph: string, limit: number) {
  const width = (text: string) => g.measureText(text).width;
  const rows: string[] = [];
  let line = '';
  for (const word of paragraph.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (width(next) <= limit) {
      line = next;
      continue;
    }
    if (line) rows.push(line);
    line = word;
    if (width(word) > limit) {
      line = '';
      for (const glyph of word) {
        if (width(line + glyph) > limit) {
          rows.push(line);
          line = '';
        }
        line += glyph;
      }
    }
  }
  if (line) rows.push(line);
  for (let i = rows.length - 1; i > 0; i--) {
    const previous = rows[i - 1].split(' ');
    let longest = width(rows[i - 1]);
    while (previous.length > 1) {
      const next = previous.at(-1) + ' ' + rows[i];
      if (width(next) >= longest) break;
      previous.pop();
      rows[i - 1] = previous.join(' ');
      rows[i] = next;
      longest = width(rows[i - 1]);
    }
  }
  return rows;
}

export function typeset(g: Ink, text: string, compact: boolean): Layout {
  const paragraphs = text.trim().split(/\s*\n\s*/);
  const sizes = compact ? [202, 186, 147, 111] : [116, 110, 96, 84, 77];
  // Keep two voices visible together even when a wide word or a proper
  // name in capitals takes nearly a row to itself on the farebox.
  if (text.length <= 104 && paragraphs.length <= 2) {
    if (compact) sizes.push(101, 92, 84, 77);
    sizes.push(70, 63);
  }
  let rows: Line[] = [];
  let size = sizes[0];
  for (const [index, candidate] of sizes.entries()) {
    if (paragraphs.length > index + 1 && index < 3) continue;
    size = candidate;
    g.font = captionFont(size);
    rows = paragraphs.flatMap((p, voice) => wrap(g, p, 1320).map(text => ({ text, voice })));
    // A word split across two rows may appear to fit while stranding a
    // letter on the next row. Try a smaller face before accepting that.
    if (rows.length <= Math.min(4, index + 1) &&
        rows.map((row) => row.text).join(' ') === text.trim().replace(/\s+/g, ' ')) break;
  }
  return { rows, size, leading: Math.round(size * 1.06) };
}
