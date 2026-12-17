const CACHE = 'smart-travel-v0.24.0-go2';
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
async function prepare(){
 const cache=await caches.open(CACHE);
 const response=await fetch('/index.html',{cache:'reload'});
 if(!response.ok)throw new Error('App unavailable');
 const html=await response.clone().text();
 let assets=[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(m=>new URL(m[1],self.location.origin)).filter(u=>u.origin===self.location.origin&&u.pathname.startsWith('/assets/')).map(u=>u.href);
 try{const r=await fetch('/precache-v0240-go2.json',{cache:'reload'});if(r.ok){const list=await r.json();assets=[...assets,...(list.assets??[]).filter(p=>typeof p==='string'&&p.startsWith('/assets/')&&!p.includes('..'))]}}catch{}
 if(!assets.some(a=>a.endsWith('.js')))throw new Error('App bundle missing');
 await cache.addAll([...new Set([...CORE.filter(p=>p!='/index.html'&&p!='/'),...assets])]);
 try{const m=await fetch('/precache-v0240-go2.json').then(r=>r.json());await cache.addAll((m.audio??[]).filter(p=>typeof p==='string'&&p.startsWith('/audio/')&&p.endsWith('.mp3')))}catch{}
 await cache.put('/index.html',response);await cache.add('/precache-v0240-go2.json').catch(()=>{});
 // The POI records live in the JS bundle. Cache photos in the background without requiring network for installation.
 try{const r=await fetch('/city-packs/venice/manifest.json',{cache:'reload'});if(r.ok&&r.headers.get('content-type')?.includes('json')){const manifest=await r.clone().json();await cache.put('/city-packs/venice/manifest.json',r);for(const photo of (manifest.photos??[]).slice(0,300)){if(typeof photo==='string'&&photo.startsWith('/city-packs/venice/photos/'))await cache.add(photo).catch(()=>{})}}}catch{}
}
self.addEventListener('install',event=>event.waitUntil(prepare().then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('smart-travel-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{
 if(event.data?.type==='OFFLINE_STATUS')event.waitUntil((async()=>{try{const cache=await caches.open(CACHE);const html=await cache.match('/index.html');event.ports[0]?.postMessage({ready:!!html})}catch{event.ports[0]?.postMessage({ready:false})}})());
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/')||url.pathname.startsWith('/.netlify/functions/'))return;
 if((url.pathname.startsWith('/city-packs/')||url.pathname.startsWith('/audio/'))&&url.pathname.endsWith('.mp3')){
   event.respondWith((async()=>{
     const cache=await caches.open(url.pathname.startsWith('/audio/')?CACHE:'smartwalk-citypack-v1');
     const hit=await cache.match(url.href);
     if(!hit)return fetch(event.request);
     const range=/^bytes=(\d+)-(\d*)$/.exec(event.request.headers.get('range')||'');
     if(!range)return hit;
     const bytes=await hit.arrayBuffer(),start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),bytes.byteLength-1):bytes.byteLength-1;
     if(start>end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${bytes.byteLength}`}});
     return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${bytes.byteLength}`,'Accept-Ranges':'bytes'}});
   })());return;
 }
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(async()=>await caches.match('/index.html')||Response.error()));return}
 event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(event.request);if(cached)return cached;const response=await fetch(event.request);if(response.ok&&(url.pathname.startsWith('/assets/')||url.pathname.startsWith('/city-packs/venice/')))await cache.put(event.request,response.clone());return response})());
});
