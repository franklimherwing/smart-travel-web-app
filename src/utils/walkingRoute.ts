import { distanceMeters } from './privateTrip';

export type Coord={latitude:number;longitude:number};
export type Turn={at:number;type:string;modifier:string;street:string};
export type WalkRoute={path:Coord[];length:number;seconds:number;turns:Turn[]};
const endpoint='https://routing.openstreetmap.de/routed-foot/route/v1/driving/';
const coordinates=(c:Coord)=>`${c.longitude.toFixed(5)},${c.latitude.toFixed(5)}`;
const meters=(a:Coord,b:Coord)=>distanceMeters({lat:a.latitude,lng:a.longitude},b);
const safePair=(p:unknown):p is [number,number]=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
export function parseWalk(data:unknown):WalkRoute {
  const d=data as {code?:string;routes?:{distance:number;duration:number;geometry?:{coordinates?:unknown[]};legs?:{steps?:{distance:number;name?:string;maneuver?:{type?:string;modifier?:string}}[]}[]}[]};
  const r=d?.routes?.[0],p=r?.geometry?.coordinates;
  if(d?.code!=='Ok'||!r||!Array.isArray(p)||p.length<2||p.length>20000||!p.every(safePair)||!Number.isFinite(r.distance)||!Number.isFinite(r.duration)||r.distance<0||r.duration<0)throw Error('No walking route');
  const path=p.map(([longitude,latitude])=>({latitude,longitude}));
  const turns:Turn[]=[];let cumulative=0;
  for(const leg of r.legs??[])for(const step of leg.steps??[]){
    const type=step.maneuver?.type;
    if(type&&type!=='depart'&&type!=='arrive')turns.push({at:cumulative,type,modifier:step.maneuver?.modifier??'',street:(step.name??'').slice(0,120)});
    cumulative+=Number.isFinite(step.distance)?Math.max(0,step.distance):0;
  }
  return {path,length:r.distance,seconds:r.duration,turns};
}
const key='smarttravel-walking-routes-v1';
type RouteRecord={id:string;route:WalkRoute;cachedAt:number};
function stored():RouteRecord[]{
  try{const x=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(x)?x:[]}catch{return []}
}
function saveRoute(id:string,route:WalkRoute){
  try{localStorage.setItem(key,JSON.stringify([{id,route,cachedAt:Date.now()},...stored().filter(r=>r.id!==id)].slice(0,30)))}catch{/* Still usable online. */}
}
export function localRoute(id:string,start:Coord,end:Coord){
  if(!id)return null;
  try {
    const cache=stored().filter(r=>r.id===id&&r.cachedAt>Date.now()-14*86400_000);
    return cache.map(r=>r.route).find(r=>r.path.length>=2&&meters(r.path[r.path.length-1],end)<100&&meters(r.path[0],start)<85)??null;
  }catch{return null}
}
let lastRequest=0;
export async function fetchWalk(id:string,start:Coord,end:Coord,signal:AbortSignal,force=false):Promise<WalkRoute>{
  const cache=force?null:localRoute(id,start,end);
  if(cache)return cache;
  if(meters(start,end)>25_000)throw Error('This stop is too far for walking mode.');
  if(!navigator.onLine)throw Error('No saved walking route from here.');
  const delay=Math.max(0,1050-(Date.now()-lastRequest));lastRequest=Date.now()+delay;
  if(delay)await new Promise(r=>setTimeout(r,delay));
  signal.throwIfAborted();
  const url=endpoint+`${coordinates(start)};${coordinates(end)}?steps=true&geometries=geojson&overview=full&generate_hints=false`;
  const r=await fetch(url,{signal,credentials:'omit'});
  if(!r.ok)throw Error('The pedestrian routing service is unavailable.');
  const route=parseWalk(await r.json());
  saveRoute(id,route);return route;
}
export function snapToRoute(route:WalkRoute, point:Coord) {
  const latScale=111195, lngScale=latScale*Math.max(.01,Math.cos(point.latitude*Math.PI/180));
  let best=Infinity,along=0,traversed=0,bearing:number|null=null;
  for(let i=1;i<route.path.length;i++){
    const a=route.path[i-1],b=route.path[i];
    const ax=(a.longitude-point.longitude)*lngScale,ay=(a.latitude-point.latitude)*latScale;
    const dx=(b.longitude-a.longitude)*lngScale,dy=(b.latitude-a.latitude)*latScale;
    const n=dx*dx+dy*dy;
    const u=n>0?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/n)):0;
    const d=Math.hypot(ax+u*dx,ay+u*dy),length=Math.sqrt(n);
    if(d<best){best=d;along=traversed+u*length;bearing=length>0?(Math.atan2(dx,dy)*180/Math.PI+360)%360:null}
    traversed+=length;
  }
  return {off:best,at:traversed?along*route.length/traversed:0,bearing};
}
export function turnStage(distance:number):20|80|0{
  return distance>=-5&&distance<=20?20:distance>20&&distance<=80?80:0;
}

export function headingMatches(heading:number|null,routeBearing:number|null){return heading!==null&&routeBearing!==null&&Math.abs((heading-routeBearing+540)%360-180)<=70}
export function arrivalWithin60m(point:{lat:number;lng:number;accuracy:number;timestamp:number},goal:Coord,now=Date.now()){return point.accuracy<=35&&now-point.timestamp<25000&&distanceMeters(point,goal)<=60}
