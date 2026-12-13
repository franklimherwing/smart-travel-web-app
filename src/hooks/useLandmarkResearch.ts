import { useEffect, useMemo, useState } from 'react';
import { extendedLandmark, researchWikiLandmarks, type WikiResearch } from '../utils/wikiLandmarkResearch';
import type { POI } from '../types/poi';

const lookupCache=new Map<string,WikiResearch|null>();
export function useLandmarkResearch(pois:POI[]){
  const [version,setVersion]=useState(0);
  const keys=pois.filter(p=>p.id.startsWith('extra:wiki:')).map(p=>p.id).sort().join(',');
  useEffect(()=>{
    const missing=keys.split(',').filter(id=>id&&!lookupCache.has(id));
    if(!missing.length)return;
    const ctrl=new AbortController();
    const timeout=setTimeout(()=>ctrl.abort(),16000);
    // A short debounce groups discoveries and avoids fetching intermediate result sets.
    const start=setTimeout(()=>{
      void researchWikiLandmarks(missing,ctrl.signal,batch=>{
        for(const [id,value] of Object.entries(batch))lookupCache.set(id,value);
        while(lookupCache.size>400)lookupCache.delete(lookupCache.keys().next().value!);
        setVersion(v=>v+1);
      }).finally(()=>clearTimeout(timeout));
    },220);
    return()=>{clearTimeout(start);clearTimeout(timeout);ctrl.abort()};
  },[keys]);
  return useMemo(()=>pois.map(p=>extendedLandmark(p,lookupCache.get(p.id))),[pois,version]);
}
