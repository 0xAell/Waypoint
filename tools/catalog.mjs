#!/usr/bin/env node
/** Build both listener guides from local, public metadata. No network or dependencies. */
import fs from 'node:fs';
import path from 'node:path';
import {fieldBook, rideLink} from './journeys.mjs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANGUAGES = new Map([
  ['en', 'English'], ['es', 'Spanish'], ['es-AR', 'Argentine Spanish'],
  ['fr', 'French'], ['ja', 'Japanese'], ['ru', 'Russian'],
]);
const REQUIRED = ['number', 'title', 'artist', 'languages', 'youtube', 'published', 'note'];
const OPTIONAL = ['title_en', 'recording', 'vocal', 'tiktok'];
const START = '<!-- catalog:start -->';
const END = '<!-- catalog:end -->';
const watch = value => typeof value === 'string' &&
  /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(value);
const portrait = value => typeof value === 'string' &&
  /^https:\/\/www\.tiktok\.com\/@0xael\/video\/[1-9]\d{18}$/.test(value);
const hasFilm = entry => Boolean(entry.youtube || entry.tiktok);
const oneLine = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 240 && value === value.trim() &&
  !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/u.test(value) &&
  !/(?:[a-z][a-z\d+.\-]*:\/\/|www\.|github\.com\/|\/Users\/|\/home\/)/i.test(value);

function validDate(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}(-\d{2})?$/.test(value)) return false;
  const full = value.length === 7 ? value + '-01' : value;
  const parsed = new Date(full + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === full;
}

export function problems(entry, file) {
  const found = [];
  const say = text => found.push(file + ': ' + text);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(file)) say('use lowercase words joined by hyphens');
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    say('expected one JSON object');
    return found;
  }
  for (const key of REQUIRED) if (!Object.hasOwn(entry, key)) say('missing ' + key);
  for (const key of Object.keys(entry)) {
    if (!REQUIRED.includes(key) && !OPTIONAL.includes(key)) say('unknown field ' + key);
  }
  if (!Number.isSafeInteger(entry.number) || entry.number < 1) say('invalid song number');
  for (const key of ['title', 'artist', 'title_en', 'note']) {
    if (Object.hasOwn(entry, key) && !oneLine(entry[key])) say(key + ' must be short, plain, single-line text');
  }
  if (!Array.isArray(entry.languages) || entry.languages.length === 0 ||
      new Set(entry.languages).size !== entry.languages.length || entry.languages.some(code => !LANGUAGES.has(code))) {
    say('languages must be recognized codes without repeats');
  } else if ('vocal' in entry && (!LANGUAGES.has(entry.vocal) || entry.languages.includes(entry.vocal))) {
    say('vocal is only for a sung language absent from the screen');
  }
  if (entry.youtube !== null && !watch(entry.youtube)) say('invalid film link');
  if ('tiktok' in entry && !portrait(entry.tiktok)) say('invalid TikTok link');
  if (!hasFilm(entry) && entry.published !== null) say('a publication date requires a film link');
  if (!validDate(entry.published)) say('invalid publication date');
  if ('recording' in entry) {
    if (!watch(entry.recording)) say('invalid recording link');
    if (entry.recording === entry.youtube) say('the recording link duplicates the film');
  }
  return found;
}

export function readCatalog(directory = path.join(root, 'catalog')) {
  const entries = [], found = [];
  const numbers = new Map(), urls = new Map(), songs = new Map();
  for (const file of fs.readdirSync(directory).filter(f => f.toLowerCase().endsWith('.json')).sort()) {
    let entry;
    try {
      entry = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
    } catch (error) {
      found.push(file + ': invalid JSON (' + error.message + ')');
      continue;
    }
    const issues = problems(entry, file);
    if (issues.length) {
      found.push(...issues);
      continue;
    }
    function unique(map, key, what) {
      if (map.has(key)) found.push(file + ': ' + what + ' already used by ' + map.get(key));
      else map.set(key, file);
    }
    unique(numbers, entry.number, 'number');
    unique(songs, [entry.artist, entry.title].join('\n').normalize('NFC').toLowerCase(), 'artist and title');
    for (const url of [entry.youtube, entry.tiktok, entry.recording]) if (url) unique(urls, url, 'video');
    entries.push({ ...entry, file });
  }
  if (!entries.length) found.push('catalog: no valid songs');
  return { entries: entries.sort((a, b) => b.number - a.number), problems: found };
}

// Keep original spelling, including punctuation, without turning titles into Markdown.
const plain = text => text.replace(/[&\\|*_`\[\]~]/g, c => '&#' + c.charCodeAt(0) + ';');
const name = entry => 'song-' + String(entry.number).padStart(3, '0');
const byArtist = (a, b) => a.artist.localeCompare(b.artist, 'ru') ||
  a.title.localeCompare(b.title, 'ru') || a.number - b.number;
const language = e => e.languages.map(code => LANGUAGES.get(code)).join(' · ');
const group = e => [...e.languages].sort().join('-').toLowerCase();
const film = e => join([e.youtube && '[Film](' + e.youtube + ')', e.tiktok && '[TikTok](' + e.tiktok + ')']);
const source = e => e.recording ? '[Recording](' + e.recording + ')' : '';
const join = parts => parts.filter(Boolean).join(' · ');

function groups(entries) {
  const buckets = new Map();
  for (const e of entries) {
    const key = group(e);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(e);
  }
  return [...buckets].map(([key, rows]) => {
    const langs = [...rows[0].languages].sort((a, b) => {
      const order = ['ru', 'ja', 'fr', 'es', 'en', 'es-AR'];
      return order.indexOf(a) - order.indexOf(b);
    });
    const label = langs.map(k => LANGUAGES.get(k)).join(' + ');
    return { key, label, rows: rows.sort(byArtist) };
  }).sort((a,b) => b.rows.length - a.rows.length || a.key.localeCompare(b.key, 'en'));
}

function languages(entries, base) {
  return join(groups(entries).map(({key,label,rows}) => '[' + label + ' (' + rows.length + ')](' + base + '#lang-' + key + ')'));
}

export function table(entries) {
  const sorted = [...entries].sort(byArtist);
  const films = sorted.filter(hasFilm);
  const others = sorted.filter(e => !hasFilm(e));
  const section = (label, desc, rows) => [
    '## ' + label, '', desc, '',
    '| Artist and song | Listen and read |', '| --- | --- |',
    ...rows.map(e => {
      const title = plain(e.title) + (e.title_en ? '<br><em>' + plain(e.title_en) + '</em>' : '');
      const links = join([film(e), source(e), '[Notes](docs/listening-notes.md#' + name(e) + ')', rideLink(e)]);
      return '| **' + plain(e.artist) + '** · ' + title + ' | ' + links + '<br>' + language(e) + ' |';
    }),
    '', '[Back to top](#waypoint) · [Browse by language](#by-language)',
  ].join('\n');
  return [
    '## By language',
    '**' + sorted.length + ' songs** · ' + films.length + ' lyric films · ' +
      sorted.filter(e => e.recording).length + ' source recordings',
    languages(entries, 'docs/listening-notes.md'),
    section('Watch the films',
      '**Film** opens the YouTube video. **TikTok** opens the portrait edition where available. **Recording** opens the source performance, which may be a live take, remix or cover. Open **Notes** for credits and edition details.', films),
    section('More songs',
      'These songs have no public lyric film linked here. Where a recording is available, you can listen to the version that inspired the translation.', others),
  ].join('\n\n');
}

export function notes(entries) {
  return [
    '# Listening notes', '', '[All songs by artist](../README.md#watch-the-films) · [How we make the films](how-its-made.md)', '',
    'Choose the languages you want to read. Some songs have separate editions. Dates refer to lyric films, in UTC.', '',
    languages(entries, ''), '',
    ...groups(entries).flatMap(({key,label,rows}) => [
      '<a name="lang-' + key + '"></a>', '', '## ' + label, '',
      ...rows.flatMap(e => [
        '<a name="' + name(e) + '"></a>', '',
        '### ' + plain(e.title) + ' — ' + plain(e.artist), '',
        join([e.title_en && '*' + plain(e.title_en) + '*', language(e),
              e.vocal && 'Sung in ' + LANGUAGES.get(e.vocal), e.published]), '',
        plain(e.note), '',
        join([film(e), source(e), rideLink(e), '[Record ' + String(e.number).padStart(3,'0') + '](../catalog/' + e.file + ')', '[Languages](#listening-notes)']), '',
      ]),
    ]),
  ].join('\n');
}

export function withTable(text, entries) {
  const from = text.indexOf(START), to = text.indexOf(END);
  if (from < 0 || to < from || from !== text.lastIndexOf(START) || to !== text.lastIndexOf(END)) {
    throw new Error('Expected exactly one ordered pair of README catalog markers');
  }
  return text.slice(0, from+START.length) + '\n\n' + table(entries) + '\n\n' + text.slice(to);
}

export function build(directory, check) {
  const {entries, problems: found} = readCatalog(path.join(directory, 'catalog'));
  if (found.length) throw new Error(found.join('\n'));
  const {linked, paper} = fieldBook(directory,entries);
  const readme = path.join(directory,'README.md');
  const products = new Map([
    [readme, withTable(fs.readFileSync(readme,'utf8'), linked)],
    [path.join(directory,'docs/listening-notes.md'),notes(linked)],
    ...(paper ? [[path.join(directory,'docs/journeys.md'),paper]] : []),
  ]);
  for (const [file, data] of products) {
    if (fs.existsSync(file) && fs.readFileSync(file,'utf8') === data) continue;
    if (check) found.push(path.relative(directory, file) + ' is stale');
    else fs.writeFileSync(file, data);
  }
  if (found.length) throw new Error(found.join('\n') + '\nRun node tools/catalog.mjs');
  return entries.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.slice(2).some(a => a !== '--check')) throw new Error('Usage: node tools/catalog.mjs [--check]');
    console.log(build(root, process.argv.includes('--check')) + ' songs. Catalog and journey guides are current.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
