import type { POI } from '../types/poi';
import { distanceKm } from '../utils/tour';
export type MapFilter='all'|'sights'|'food'|'coffee';
export function pinKind(p:POI){return p.placeKind??(p.category==='food'?(/café|cafe|coffee|espresso/i.test(p.name)?'coffee':/gelat|ice cream/i.test(p.name)?'gelato':'food'):p.category==='nature'?'park':'sight')}
export function matchesMapFilter(p:POI,f:MapFilter){const k=pinKind(p);return f==='all'||(f==='sights'&&['sight','park'].includes(k))||(f==='food'&&['food','coffee','gelato','market'].includes(k))||(f==='coffee'&&['coffee','gelato'].includes(k))}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function mergePlaces(original:POI[],extra:POI[]){const result=[...original];for(const p of extra){if(result.some(q=>q.id===p.id||(distanceKm(p,q)<.05&&[q.name,q.nameEs].filter(Boolean).some(n=>norm(n!)===norm(p.name)))))continue;result.push(p)}return result}
export function nearestPlaces(pois:POI[],origin:{lat:number;lng:number},filter:MapFilter='all'){return pois.filter(p=>matchesMapFilter(p,filter)).sort((a,b)=>distanceKm(origin,a)-distanceKm(origin,b)||a.id.localeCompare(b.id))}

// Budgeted nearby sightseeing, not a guaranteed routed ETA. Keep it separate from curated itineraries.
export function buildQuickTour(pois:POI[],origin:{lat:number;lng:number},minutes=30){
  const candidates=pois.filter(p=>['sight','park'].includes(pinKind(p)));
  const remaining=[...candidates]; const plan:POI[]=[];let cursor=origin,budget=minutes;
  while(remaining.length&&plan.length<Math.max(1,Math.floor(minutes/8))){
    remaining.sort((a,b)=>distanceKm(cursor,a)-distanceKm(cursor,b)||a.id.localeCompare(b.id));
    const next=remaining.shift()!;const estimate=Math.max(1,Math.ceil(distanceKm(cursor,next)/.08*1.35))+5;
    if(estimate>budget)break;
    plan.push(next);budget-=estimate;cursor=next;
  }
  return plan;
}
