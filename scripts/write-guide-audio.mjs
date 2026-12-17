import {rolldown} from 'rolldown';
import {mkdtemp,readFile,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=await mkdtemp(join(tmpdir(),'travel-audio-'));
const b=await rolldown({input:{europe:'src/data/europe-pois.ts',venice:'src/data/veniceGuides.ts'}});
await b.write({dir,format:'esm',entryFileNames:'[name].mjs',chunkFileNames:'[name]-[hash].mjs'});
const {europePOIs}=await import(join(dir,'europe.mjs'));
const {withVeniceGuides}=await import(join(dir,'venice.mjs'));
const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return (h>>>0).toString(16)};
const selected=withVeniceGuides(europePOIs).filter(p=>/^(venice|vienna|munich|porto)-/.test(p.id)&&p.sources?.length);
await mkdir('public/audio',{recursive:true});const list={};
function record(name,text){const txt=join(dir,name+'.txt');return writeFile(txt,text).then(()=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','flite=voice=slt:textfile='+txt,'-ar','22050','-ac','1','-b:a','24k','public/audio/'+name+'.mp3']))}
await record('guide-ready','Your walking guide is ready. Follow the route on your map.');
for(const p of selected){const text=(p.story?.en??p.longDescription).split(/\s+/).slice(0,300).join(' ');if(!text.trim())continue;const key=hash(text);if(!list[key]){await record(key,text);list[key]='/audio/'+key+'.mp3';}console.log(p.name,key)}
await writeFile('src/data/guideAudio.ts',"// Generated from existing source-attributed English guide stories.\nconst files:Record<string,string>="+JSON.stringify(list)+";\nexport function recordedGuide(text:string){let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return files[(h>>>0).toString(16)]}\n");
