// Freeze a real development build for one camera take. Unlike the live
// development server this has no reload client. No server is started and
// only the in-memory build and the game's public resources can be opened.
// The private disc routes are mounted later by album-soundstage.mjs.
import { build } from 'vite';
import { extname, relative, resolve, sep } from 'node:path';
import { readdir } from 'node:fs/promises';

export async function negative(page){
 const packed=await build({
   logLevel:'error',
   define:{'import.meta.env.DEV':'true'},
   build:{write:false,copyPublicDir:false,minify:false,reportCompressedSize:false},
 });
 const origin='http://127.0.0.1:5173';
 const assets=new Map();
 const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'};
 for(const part of (Array.isArray(packed)?packed:[packed]))for(const file of part.output){
   const src=file.type==='chunk'?file.code:file.source;
   assets.set('/'+file.fileName,{body:typeof src==='string'?src:Buffer.from(src),contentType:mime[extname(file.fileName)]||'application/octet-stream'});
 }
 if(!assets.has('/index.html'))throw Error('No game on the soundstage');
 const root=resolve('public');
 for(const file of await readdir(root,{withFileTypes:true,recursive:true})){
   if(!file.isFile())continue;
   const path=resolve(file.parentPath,file.name);
   const key='/'+relative(root,path).split(sep).join('/');
   if(!assets.has(key))assets.set(key,{path});
 }
 await page.route('**/*',route=>{
  const u=new URL(route.request().url());
  const asset=u.origin===origin && assets.get(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));
  return asset?route.fulfill(asset):route.abort();
 });
 return origin+'/';
}
