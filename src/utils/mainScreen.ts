import type { POI } from '../types/poi';
import { distanceKm } from './tour';
import { pinKind } from '../data/mapFirst';
import { fetchWalk, type WalkRoute, type Coord } from './walkingRoute';
export const RADIUS_METRES=3*1609.344;
type LatLng={lat:number;lng:number};
export const insideRadius=(places:POI[],origin:LatLng)=>places.filter(p=>distanceKm(origin,p)*1000<=RADIUS_METRES);
export const coord=(p:LatLng):Coord=>({latitude:p.lat,longitude:p.lng});
export type RoutedStop={place:POI;route:WalkRoute;visitMinutes:number};
export type RoutedPlan={stops:RoutedStop[];minutes:number;km:number};
export function walkingOrder(places:POI[],origin:LatLng){const pending=[...places],ordered:POI[]=[];let cursor=origin;while(pending.length){pending.sort((a,b)=>distanceKm(cursor,a)-distanceKm(cursor,b)||a.id.localeCompare(b.id));cursor=pending.shift()!;ordered.push(cursor as POI)}return ordered}
export async function makeRoutedPlan(places:POI[],origin:LatLng,minutes:number|null,signal:AbortSignal):Promise<RoutedPlan>{
 const candidates=walkingOrder(insideRadius(places,origin).filter(p=>minutes===null||['sight','park'].includes(pinKind(p))),origin);
 let cursor=origin,total=0,km=0;const stops:RoutedStop[]=[];
 for(const p of candidates.slice(0,minutes===null?20:Math.min(8,Math.floor(minutes/5)))){
  signal.throwIfAborted();const route=await fetchWalk('explore:'+p.id,coord(cursor),coord(p),signal);
  const visitMinutes=5, elapsed=route.seconds/60+visitMinutes;
  if(minutes!==null&&total+elapsed>minutes)break;
  total+=elapsed;km+=route.length/1000;stops.push({place:p,route,visitMinutes});cursor=p;
 }
 return {stops,minutes:Math.ceil(total),km};
}
