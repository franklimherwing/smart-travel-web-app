import type { POI } from '../types/poi';

export type WikiResearch={extract:string;language:'en'|'es';article:string;item?:string};
const identity=/^extra:wiki:(en|es):([1-9]\d{0,14})$/;
type Page={pageid?:number;extract?:unknown;pageprops?:{wikibase_item?:unknown;disambiguation?:unknown}};

export async function researchWikiLandmarks(ids:string[],signal:AbortSignal,onBatch:(data:Record<string,WikiResearch|null>)=>void){
  for(const lang of ['en','es'] as const){
    const unique=[...new Set(ids)].flatMap(id=>{const m=id.match(identity);return m?.[1]===lang?[m[2]]:[]}).slice(0,40);
    for(let i=0;i<unique.length;i+=20){
      if(signal.aborted)return;
      const batch=unique.slice(i,i+20);
      const query=new URLSearchParams({action:'query',prop:'extracts|pageprops',ppprop:'wikibase_item|disambiguation',exintro:'1',explaintext:'1',exlimit:'max',exchars:'1050',pageids:batch.join('|'),format:'json',formatversion:'2',origin:'*',maxlag:'5'});
      try {
        const response=await fetch(`https://${lang}.wikipedia.org/w/api.php?${query}`,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if(!response.ok)throw Error('Landmark references unavailable');
        const result=await response.json() as {error?:unknown;query?:{pages?:Page[]}};
        if(result.error||!Array.isArray(result.query?.pages))throw Error('Landmark references unavailable');
        const out:Record<string,WikiResearch|null>=Object.fromEntries(batch.map(id=>[`extra:wiki:${lang}:${id}`,null]));
        for(const page of result.query.pages){
          if(!batch.includes(String(page.pageid))||page.pageprops?.disambiguation!==undefined)continue;
          const extract=typeof page.extract==='string'?page.extract.trim().slice(0,1100):'';
          const item=typeof page.pageprops?.wikibase_item==='string'&&/^Q[1-9]\d{0,14}$/.test(page.pageprops.wikibase_item)?page.pageprops.wikibase_item:undefined;
          if(extract.length>24||item)out[`extra:wiki:${lang}:${page.pageid}`]={extract,language:lang,article:`https://${lang}.wikipedia.org/?curid=${page.pageid}`,item};
        }
        if(!signal.aborted)onBatch(out);
      }catch{if(signal.aborted)return}
    }
  }
}

export function extendedLandmark(p:POI,entry:WikiResearch|null|undefined):POI{
  if(!entry)return p;
  return {...p,wikiResearch:entry,sources:[...p.sources,...(entry.item?[{label:'Wikidata',url:`https://www.wikidata.org/wiki/${entry.item}`}]:[])]};
}

export function wikiAudioExcerpt(entry:WikiResearch){
  const first=entry.extract.replace(/\s+/g,' ').split(/(?<=[.!?])\s+/).slice(0,2).join(' ');
  return first.length<=380?first:first.slice(0,377).replace(/\s+\S*$/,'')+'…';
}
