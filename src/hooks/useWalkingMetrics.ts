import {useEffect,useState} from 'react';
import {nearestPlaces} from '../data/mapFirst';
import type {POI} from '../types/poi';
import type {RowMetric} from '../components/SimpleUI';
import {localRoute} from '../utils/walkingRoute';
import {coord} from '../utils/mainScreen';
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
  if(!navigator.onLine){setFailed(true);return}
  // One limited table at a time; no large burst of per-place calls to the public routing service.
  const pending=closest.filter(p=>!existing[p.id]);const timeout=setTimeout(()=>controller.abort(),30000);
  (async()=>{try{for(let i=0;i<pending.length;i+=40){const batch=pending.slice(i,i+40);if(!alive)return;
    const url=endpoint+[origin,...batch].map(point).join(';')+'?sources=0&annotations=distance,duration';
    const res=await fetch(url,{signal:controller.signal,credentials:'omit'});if(!res.ok)throw Error('Routing unavailable');const data=await res.json();
    if(data.code!=='Ok'||!Array.isArray(data.distances?.[0])||!Array.isArray(data.durations?.[0]))throw Error('Missing distance table');
    const add:Record<string,RowMetric>={};batch.forEach((p,j)=>{const meters=data.distances[0][j+1],seconds=data.durations[0][j+1];if(Number.isFinite(meters)&&Number.isFinite(seconds))add[p.id]={meters,seconds}});if(alive)setMetrics(prev=>({...prev,...add}));if(i+40<pending.length)await new Promise(r=>setTimeout(r,1100));
  }}catch{if(alive)setFailed(true)}finally{clearTimeout(timeout)}})();
  return()=>{alive=false;controller.abort();clearTimeout(timeout)};
 // Bucket GPS movement so a walking update doesn't restart all requests.
 },[key,enabled]);
 return {metrics,failed};
}
