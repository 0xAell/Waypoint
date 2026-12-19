import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { problems, readCatalog, notes, table, withTable, build } from './catalog.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const url = id => 'https://www.youtube.com/watch?v=' + id;
const record = {number: 1, title: 'A song', artist: 'A band', languages: ['ru', 'en'],
  recording: url('1234567890a'), youtube: url('1234567890b'), published: '2024-02-29', note: 'Acoustic take.'};
const valid = (update, file='a-song.json') => !problems({...record, ...update},file).length;
const fixture = t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'waypoint-test-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  for (const name of ['catalog','docs']) fs.mkdirSync(path.join(dir,name));
  fs.writeFileSync(path.join(dir,'README.md'),'# Waypoint\n<!-- catalog:start -->\n<!-- catalog:end -->\n');
  const write = (name, value) => fs.writeFileSync(path.join(dir,'catalog',name+'.json'),JSON.stringify(value));
  write('one',record);
  return {dir,write};
};

test('a recording can stand alone, and a film can have no known source link', () => {
  assert.ok(valid({}));
  assert.ok(valid({youtube:null, published:null}));
  const {recording,...filmOnly}=record;
  assert.deepEqual(problems(filmOnly,'film.json'),[]);
  assert.ok(!valid({youtube:null}));
  assert.ok(!valid({recording:null}));
  assert.ok(!valid({recording:record.youtube}));
  assert.ok(!valid({recording:record.recording+'\n'}));
  for (const link of ['http://example.com', 'https://youtu.be/1234567890a', url('short'),record.youtube+'&t=1']) {
    assert.ok(!valid({recording:link}));
    assert.ok(!valid({youtube:link}));
  }
});

test('a portrait edition gets its own link without counting the film twice', t => {
  const tiktok = 'https://www.tiktok.com/@0xael/video/1234567890123456789';
  const paired = {...record, tiktok, file:'one.json'};
  const vertical = {...paired, youtube:null};
  for (const song of [paired,vertical]) {
    assert.ok(valid({tiktok, youtube:song.youtube}));
    const page = table([song,{...record,number:2,title:'B',youtube:url('1234567890c')}]);
    assert.ok(page.includes('2 lyric films'));
    assert.ok(page.split('## More songs')[0].includes('[TikTok](' + tiktok + ')'));
    assert.ok(notes([song]).includes('[TikTok](' + tiktok + ')'));
  }
  for (const link of [null, tiktok + '?share=1', tiktok.replace('@0xael','@another'), tiktok.slice(0,-1)]) {
    assert.ok(!valid({tiktok:link}));
  }
  const {dir,write}=fixture(t);
  write('one',{...record,tiktok});
  write('two',{...record,number:2,title:'B',youtube:null,recording:url('1234567890c'),tiktok});
  assert.throws(()=>build(dir,false),/video already/);
});

test('publication dates retain honest precision', () => {
  for (const date of ['2024-02-29','2024-02',null]) assert.ok(valid({published:date}));
  for (const date of ['2023-02-29','2026-04-31','2026-00','2026-13','2026-2','yesterday',1]) {
    assert.ok(!valid({published:date}));
  }
});

test('limit the public record to plain metadata', () => {
  for (const note of [' ', 'x'.repeat(241),'one\ntwo','a\u2028b','x\u202ey','<a href=x>','/Users/demo/Desktop','https://example.com']) {
    assert.ok(!valid({note}));
  }
  for (const patch of [{languages:[]},{languages:['ru','ru']},{languages:['constructor']},{languages:['en',null]},
    {vocal:'no'},{vocal:'ru'},{number:0},{artist:true},{title_en:'  '},{transcript:'text'},{file:'other.json'}]) {
    assert.ok(!valid(patch));
  }
  assert.ok(valid({languages:['en'],vocal:'ru'}));
  assert.ok(!valid({},'bad name.json'));
  assert.ok(!valid({},'../track.json'));
  assert.equal(problems(null,'a.json').length,1);
});

test('duplicate identities and videos across roles stop the build', t => {
  const {dir,write}=fixture(t);
  const alt={...record,number:2,title:'B',youtube:null,published:null,recording:record.youtube};
  write('two',alt);
  assert.throws(()=>build(dir,false),/video already/);
  write('two',{...alt,number:1,title:record.title.toUpperCase()});
  const issues=readCatalog(path.join(dir,'catalog')).problems.join('\n');
  assert.match(issues,/number already/);
  assert.match(issues,/artist and title already/);
  write('two',null);
  assert.throws(()=>build(dir,false),/expected one JSON object/);
});

test('both generated pages must be current and check mode cannot write', t => {
  const {dir}=fixture(t);
  assert.throws(()=>build(dir,true),/README\.md is stale/);
  assert.equal(build(dir,false),1);
  assert.equal(build(dir,true),1);
  const file=path.join(dir,'docs/listening-notes.md');
  fs.writeFileSync(file,'old notes');
  assert.throws(()=>build(dir,true),/listening-notes\.md is stale/);
  assert.equal(fs.readFileSync(file,'utf8'),'old notes');
  assert.throws(()=>withTable('no markers',[]),/markers/);
  assert.throws(()=>withTable('<!-- catalog:start --><!-- catalog:start --><!-- catalog:end -->',[]),/markers/);
});

test('Markdown punctuation stays text and the links are grouped by the displayed languages', () => {
  const sample={...record,file:'one.json',title:'a | [x](y) *',youtube:null,published:null,languages:['en'],vocal:'ru'};
  const page=table([sample]);
  assert.ok(!page.includes('[x](y)'));
  assert.ok(!page.includes('[Film]('));
  assert.ok(page.includes('[Recording]('));
  assert.ok(notes([sample]).includes('Sung in Russian'));
  assert.ok(notes([sample]).includes('name="lang-en"'));
});

test('every public song has exactly one note, link and local record', () => {
  const {entries,problems}=readCatalog();
  assert.deepEqual(problems,[]);
  assert.equal(build(root,true),entries.length);
  const page=table(entries), detail=notes(entries);
  for (const e of entries) {
    const id='song-'+String(e.number).padStart(3,'0');
    for (const [haystack,needle] of [[page,'listening-notes.md#'+id+')'],[detail,'name="'+id+'"'],[detail,'../catalog/'+e.file+')']]) {
      assert.equal(haystack.split(needle).length,2,needle);
    }
    for (const url of [e.recording,e.youtube,e.tiktok].filter(Boolean)) {
      assert.equal(page.split(url).length,2);
      assert.equal(detail.split(url).length,2);
    }
  }
});

test('published pages keep listener links public and local anchors intact', () => {
  const pages=['README.md', 'catalog/README.md', ...fs.readdirSync(path.join(root,'docs')).filter(x=>x.endsWith('.md')).map(x=>'docs/'+x)];
  for (const file of pages) {
    const text=fs.readFileSync(path.join(root,file),'utf8');
    assert.doesNotMatch(text,/github\.com\/0xAell\/lyrics|untagged-|\/Users\/|file:\/\//i);
    for (const [,href] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (href.startsWith('https://')) continue;
      const [target,anchor]=href.split('#');
      const dest=target?path.resolve(root,path.dirname(file),target):path.join(root,file);
      assert.ok(dest.startsWith(root+path.sep) || dest===root,href);
      assert.ok(fs.existsSync(dest),file+' → '+href);
      if (anchor) {
        const md=fs.readFileSync(dest,'utf8');
        const ids=[...md.matchAll(/^#+ (.+)$/gm)].map(m=>m[1].toLowerCase().replaceAll(' ','-'));
        assert.ok(md.includes('name="'+anchor+'"') || ids.includes(anchor),href);
      }
    }
  }
});
