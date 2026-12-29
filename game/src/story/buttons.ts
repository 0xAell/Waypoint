import { icon } from '../ui/glyphs';

export const two = (i: number) => String(i).padStart(2, '0');
export const request = (action: string, content: string, cls = '', disabled = false) =>
  `<button type="button" class="${cls}" data-do="${action}" ${disabled ? 'disabled' : ''}>${content}</button>`;
export const primary = (action: string, content: string, disabled = false) =>
  request(action, content, 'btn primary', disabled);
export const secondary = (action: string, content: string) => request(action, content, 'btn secondary');
export const closeX = (label: string, action = 'walk') =>
  `<button class="round" data-do="${action}" aria-label="${label}">${icon('exit')}</button>`;
