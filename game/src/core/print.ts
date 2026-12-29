/** Keep high-resolution prints at 300 ppi without a second compression
 * pass. Store new photographs with their density from the start. Reprints
 * of a previously saved image must preserve every byte of that file. */
export function printJpeg(sheet: HTMLCanvasElement, quality = 0.971) {
  const raw = sheet.toDataURL('image/jpeg', quality);
  const prefix = 'data:image/jpeg;base64,';
  if (!raw.startsWith(prefix)) throw Error('No print');
  const offset = prefix.length;
  const header = atob(raw.slice(offset, offset + 32));
  if (!header.startsWith('\xff\xd8')) throw Error('Bad picture');
  const density = '\x01\x01\x2c\x01\x2c';
  if (header.startsWith('\xff\xe0', 2) && header.startsWith('JFIF\0', 6)) {
    return prefix + btoa(header.slice(0, 13) + density + header.slice(18)) + raw.slice(offset + 32);
  }
  // Add a standard APP0 record if the browser omitted it. Both lengths
  // are multiples of three so we can keep the rest of the encoded stream.
  const jfif = '\xff\xe0\0\x10JFIF\0\x01\x01' + density + '\0\0';
  return prefix + btoa(header.slice(0, 2) + jfif + header.slice(2)) + raw.slice(offset + 32);
}
