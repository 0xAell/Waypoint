import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Test the files the driver takes home, including the JFIF density record.
// No real-time travel and no camera or microphone permission.
export function printSize(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.equal(bytes.subarray(6, 10).toString(), 'JFIF');
  assert.deepEqual([...bytes.subarray(13, 18)], [1, 1, 44, 1, 44], 'Expected 300 pixels per inch on both axes');
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  for (let at = 2; at + 10 < bytes.length && bytes[at] === 255;) {
    if ([192, 193, 194].includes(bytes[at + 1])) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  throw Error('No frame size');
}

export async function checkPrint(file, expected) {
  const size = printSize(await readFile(await file.path()));
  if (expected) assert.deepEqual(size, expected);
  else
    assert.ok(
      size.every((n) => n >= 512),
      'Undersized print ' + file.suggestedFilename(),
    );
}
