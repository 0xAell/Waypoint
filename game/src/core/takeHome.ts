/** Share one download path across the site and the local HTML edition. */
export function takeHome(name: string, contents: string | Blob) {
  const a = document.createElement('a');
  const object = typeof contents !== 'string';
  a.href = object ? URL.createObjectURL(contents) : contents;
  a.download = name;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  if (object) window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
