import {useEffect,useState} from 'react';
import {nearestPlaces} from '../data/mapFirst';
import type {POI} from '../types/poi';
import type {RowMetric} from '../components/SimpleUI';
import {fetchWalk,localRoute} from '../utils/walkingRoute';
import {coord} from '../utils/mainScreen';
import {tableMetrics,ROUTE_FALLBACK_LIMIT} from '../utils/walkingMetrics';
type Origin={lat:number;lng:number};
const endpoint='https://routing.openstreetmap.de/routed-foot/table/v1/driving/';
const point=(p:Origin)=>p.lng.toFixed(5)+','+p.lat.toFixed(5);
export function useWalkingMetrics(places:POI[],origin:Origin,enabled:boolean){
 const [metrics,setMetrics]=useState<Record<string,RowMetric>>({});const [failed,setFailed]=useState(false);
 const key=origin.lat.toFixed(3)+','+origin.lng.toFixed(3)+':'+places.map(p=>p.id).join(',');
 useEffect(()=>{
  if(!enabled)return;
  const controller=new AbortController();let alive=true;
  const closest=nearestPlaces(places,origin);const existing:Record<string,RowMetric>={};
  for(const p of closest){const cached=localRoute('explore:'+p.id,coord(origin),coord(p));if(cached)existing[p.id]={meters:cached.length,seconds:cached.seconds}}
  setMetrics(existing);setFailed(false);
  if(!navigator.onLine){setFailed(closest.some(p=>!existing[p.id]));return}
  // Explicit destination indices avoid including the origin in the service's result matrix.
  // Limit requests, and if a table is not supported, route only the six nearest unresolved places.
  const pending=closest.filter(p=>!existing[p.id]);const timeout=setTimeout(()=>controller.abort(),30000);
  const publish=(add:Record<string,RowMetric>)=>{Object.assign(existing,add);if(alive)setMetrics({...existing})};
  (async()=>{try{
   for(let i=0;i<pending.length;i+=40){const batch=pending.slice(i,i+40);if(!alive)return;
    const url=endpoint+[origin,...batch].map(point).join(';')+'?sources=0&destinations='+batch.map((_,j)=>j+1).join(';')+'&annotations=distance,duration';
    const res=await fetch(url,{signal:controller.signal,credentials:'omit'});
    if(!res.ok)throw Error('Routing unavailable');
    publish(tableMetrics(batch.map(p=>p.id),await res.json()));
    if(i+40<pending.length)await new Promise(r=>setTimeout(r,1100));
   }
  }catch{/* Route the closest unresolved POIs below, without claiming estimates are routes. */}
  try{
   for(const p of closest.filter(p=>!existing[p.id]).slice(0,ROUTE_FALLBACK_LIMIT)){
    if(!alive||controller.signal.aborted)break;
    try{const route=await fetchWalk('explore:'+p.id,coord(origin),coord(p),controller.signal);publish({[p.id]:{meters:route.length,seconds:route.seconds}})}catch{if(controller.signal.aborted)break}
   }
   if(alive)setFailed(closest.some(p=>!existing[p.id]));
  }finally{clearTimeout(timeout)}})();
  return()=>{alive=false;controller.abort();clearTimeout(timeout)};
 // Bucket GPS movement so a walking update doesn't restart all requests.
 },[key,enabled]);
 return {metrics,failed};
}
