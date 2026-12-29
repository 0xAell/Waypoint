import cover from '../album/cover.webp?url';

export type FrameSet = 'Views' | 'Visitors' | 'Keepsakes' | 'Street';

/** On the web these are local game photographs loaded on demand. The portable
 * edition can carry small prints inline. A missing folder never turns into
 * a fetch from another site or the current directory beside a single file. */
export function printAt(n: number, kind: FrameSet = 'Views') {
  if (!Number.isInteger(n) || n < 1 || n > 999) return cover;
  const number = String(n).padStart(3, '0');
  const plate = document.getElementById('waypoint-' + kind + '-' + number)?.textContent;
  if (plate) return 'data:image/webp;base64,' + plate;
  if (location.protocol === 'file:' && !document.getElementById('waypoint-gallery')) return cover;
  return './' + kind + '/' + number + '.webp';
}

export function fillPhoto(element: HTMLElement, photo: string) {
  // Only a local image returned by printAt(), never imported ticket text.
  element.style.backgroundImage = 'url("' + photo + '")';
}
