import type { POI, POICategory } from '../types/poi';
import { distanceKm } from './tour';
import { asMarker, type SavedPlace } from './placeDiscovery';

type Coordinates={lat:number;lng:number};
export const NEARBY_KM=3.218688; // Exactly two statute miles.
export const KM_PER_MILE=1.609344;
export type OnlineNearbyStatus='off'|'loading'|'ready'|'error';

// A 0.02° cell is at most 1.58 km from any point it contains. The lookup
// requests 5 km around the cell center and filters precisely on the device.
export function nearbyArea({lat,lng}:Coordinates):Coordinates {
  return {lat:Math.round(lat*50)/50,lng:Math.round(lng*50)/50};
}

const categories: [POICategory,RegExp][]=[
  ['nature',/\b(park|garden|reserve|botanical|beach|waterfall|lookout|viewpoint|parque|jard[ií]n|mirador|playa)\b/i],
  ['art',/\b(museum|gallery|theat(?:re|er)|opera|museo|galer[ií]a|teatro|[óo]pera)\b/i],
  ['religion',/\b(church|cathedral|basilica|chapel|mosque|synagogue|temple|iglesia|catedral|bas[ií]lica|capilla|mezquita)\b/i],
  ['food',/\b(market|food hall|mercado|caf[eé]|pastry shop|bakery|panader[ií]a)\b/i],
  ['history',/\b(archaeological|archeological|ruins|historic|memorial|monument|arch of|castle|fort|monumento|hist[óo]ric[oa]|arqueol[óo]gic[oa]|ruinas|castillo)\b/i],
  ['architecture',/\b(palace|bridge|fountain|square|palazzo|villa|piazza|palacio|puente|fuente|plaza)\b/i],
  ['culture',/\b(library|visitor center|cultural center|biblioteca|centro cultural)\b/i],
];
const exclude=/\b(metro station|train station|bus stop|metro line|railway station|school|sports club|university department|embassy|hospital|estaci[oó]n de metro|colegio|embajada)\b/i;
const nameKey=(name:string)=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const sortDistance=(center:Coordinates)=>(a:POI,b:POI)=>distanceKm(center,a)-distanceKm(center,b);
export function withinTwoMiles(places:POI[],center:Coordinates){
  return places.filter(p=>distanceKm(center,p)<=NEARBY_KM).sort(sortDistance(center));
}
export function localAttractions(guided:POI[], online:SavedPlace[], center:Coordinates, es:boolean) {
  const local=withinTwoMiles(guided,center);
  const known=new Set(local.flatMap(p=>[p.name,p.nameEs??'']).map(nameKey));
  const remote:POI[]=[];
  const overflow:POI[]=[];
  const counts=new Map<POICategory,number>();
  const candidates=online.map(p=>({p,d:distanceKm(center,p)})).filter(({d})=>d<=NEARBY_KM).sort((a,b)=>a.d-b.d);
  for(const {p} of candidates){
    const text=p.name+' '+p.description;
    const category=categories.find(([,re])=>re.test(text))?.[0];
    const key=nameKey(p.name);
    if(!category||exclude.test(text)||!key||known.has(key))continue;
    const alreadyMapped=local.some(other=>{
      if(distanceKm(other,p)>.075)return false;
      const names=[other.name,other.nameEs??''].map(nameKey).filter(s=>s.length>5);
      return names.some(s=>s.includes(key)||key.includes(s));
    });
    if(alreadyMapped)continue;
    known.add(key);
    const marker=asMarker(p,es,category);
    const count=counts.get(category)??0;
    if(count<10){remote.push(marker);counts.set(category,count+1)}else overflow.push(marker);
    if(remote.length===35)break;
  }
  const extra=[...remote,...overflow].slice(0,35);
  return {all:[...local,...extra].sort(sortDistance(center)),extra};
}
