import {readdir,writeFile,stat} from 'node:fs/promises';
const assets=(await readdir('dist/assets')).filter(p=>/\.(js|css)$/.test(p)).map(p=>'/assets/'+p);
const audio=(await readdir('dist/audio').catch(()=>[])).filter(p=>p.endsWith('.mp3')).map(p=>'/audio/'+p);
const files=[...audio,'/index.html','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/city-packs/venice/manifest.json',...assets];
const bytes=(await Promise.all(files.map(p=>stat('dist'+p).then(s=>s.size).catch(()=>0)))).reduce((a,b)=>a+b,0);
await writeFile('dist/precache-v0240-go3.json',JSON.stringify({assets,files,bytes,audio}));
