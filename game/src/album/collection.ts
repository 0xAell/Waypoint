import { Drawer, Library } from './library';
import songs from './list.json';
import programme from '../waypoint/performances.json?raw';

/** Both editions use one copy of the timed catalogue. Only a local edition
 * with an embedded programme can opt in to the owner's saved replacements. */
export function openCollection(withDrawer = false) {
  const edition = document.getElementById('waypoint-programme')?.textContent;
  const local = withDrawer && edition && location.protocol === 'file:' && 'indexedDB' in window;
  return new Library(songs, edition || programme, local ? new Drawer() : undefined);
}
