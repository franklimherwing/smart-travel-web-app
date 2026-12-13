import { wikiAudioExcerpt } from './wikiLandmarkResearch';
import type { POI } from '../types/poi';
import type { Lang } from './dayCards';
import { distanceMeters } from './privateTrip';

type Point={lat:number;lng:number};
const wikiLanguage=(p:POI)=>p.id.match(/^extra:wiki:(en|es|pt):/)?.[1] as Lang|undefined;
const nameKey=(name:string)=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const clip=(text:string)=>text.length>210?text.slice(0,207).replace(/\s+\S*$/,'')+'…':text;
const clean=(text:string|undefined)=>text?.trim().replace(/\s+/g,' ')??'';
const sentence=(text:string)=>/[.!?…]$/.test(text)?text:text+'.';

export function findWalkLandmark(places:readonly POI[],position:Point,goal:Point,goalName:string,heard:ReadonlySet<string>,lang:Lang){
  const dest=nameKey(goalName);
  return places.flatMap(p=>{
    const distance=distanceMeters(position,{latitude:p.lat,longitude:p.lng}), key=nameKey(p.name);
    if(!key||!Number.isFinite(distance)||distance>95||heard.has(key)||key===dest||distanceMeters(goal,{latitude:p.lat,longitude:p.lng})<32)return [];
    const localized=lang==='es'&&!!(p.shortDescriptionEs||p.factsEs?.[0]);
    const enriched=p.wikiResearch?.extract?wikiAudioExcerpt(p.wikiResearch):'';
    const lead=clean(enriched||(localized?p.shortDescriptionEs:p.shortDescription));
    const fact=clean(localized?p.factsEs?.[0]:p.facts?.[0]);
    const detail=[lead,fact!==lead?fact:''].filter(Boolean).join(' ');
    if(detail.length<12||/^(Place on the map\.|Lugar del mapa\.)$/i.test(detail))return [];
    const title=(localized?p.nameEs:p.name)||p.name;
    const voiceLang=wikiLanguage(p)??(localized?'es':'en');
    const intro={en:'Nearby',es:'Cerca de aquí',pt:'Aqui perto'}[voiceLang];
    const credit=enriched?(voiceLang==='es'?' Según Wikipedia.':' From Wikipedia.'):'';
    return [{key,title,voiceLang,distance,text:`${intro}: ${sentence(title)}${credit} ${sentence(clip(detail))}`}];
  }).sort((a,b)=>a.distance-b.distance)[0];
}
