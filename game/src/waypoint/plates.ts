import cover from '../album/cover.webp?url';

export type FrameSet = 'Views' | 'Visitors' | 'Keepsakes' | 'Street';

// Portable prints are immutable for the lifetime of this document. Reuse
// each object URL across the shelf, planner and passport until page unload.
const prints = new WeakMap<HTMLScriptElement, string>();

function embeddedPrint(node: HTMLElement): string {
  if (!(node instanceof HTMLScriptElement) || node.type !== 'application/octet-stream') return cover;
  const cached = prints.get(node);
  if (cached) return cached;
  const encoded = node.textContent;
  if (!encoded || encoded.length > 4 * 1024 * 1024) return cover;

  // Only hand the image element a browser-generated URL. Damaged or missing
  // WebP envelopes should show the built-in cover, never a broken print.
  let binary: string;
  try {
    binary = atob(encoded);
  } catch {
    return cover;
  }
  if (!binary.startsWith('RIFF') || binary.slice(8, 12) !== 'WEBP' || binary.length < 20) return cover;
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  if (new DataView(bytes.buffer).getUint32(4, true) !== bytes.length - 8) return cover;
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
  prints.set(node, url);
  return url;
}

/** On the web these are local game photographs loaded on demand. The portable
 * edition can carry small prints inline. A missing folder never turns into
 * a fetch from another site or the current directory beside a single file. */
export function printAt(n: number, kind: FrameSet = 'Views') {
  if (!Number.isInteger(n) || n < 1 || n > 999) return cover;
  const number = String(n).padStart(3, '0');
  const plate = document.getElementById('waypoint-' + kind + '-' + number);
  if (plate) return embeddedPrint(plate);
  if (location.protocol === 'file:' && !document.getElementById('waypoint-gallery')) return cover;
  return './' + kind + '/' + number + '.webp';
}

export function fillPhoto(element: HTMLElement, photo: string) {
  // Only a local image returned by printAt(), never imported ticket text.
  element.style.backgroundImage = 'url("' + photo + '")';
}
