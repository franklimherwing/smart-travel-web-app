import type { POI } from '../types/poi';

export type SavedPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  description: string;
  source?: string;
};
const KEY = 'smarttravel-extra-places-v1';
const wikiPage = /^https:\/\/(en|es)\.wikipedia\.org\/\?curid=\d+$/;
const valid = (p: SavedPlace) => p && typeof p.id === 'string' && /^extra:[\w:-]{1,120}$/.test(p.id)
  && typeof p.name === 'string' && p.name.trim().length > 0 && p.name.length <= 180
  && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lng) && Math.abs(p.lng) <= 180
  && typeof p.description === 'string' && p.description.length <= 400 && (!p.source || wikiPage.test(p.source));
export function readPlaces(): SavedPlace[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(data) ? data.filter(valid).slice(0, 100) : [];
  } catch { return []; }
}
export function storePlaces(places: SavedPlace[]) {
  try { localStorage.setItem(KEY, JSON.stringify(places)); return true; } catch { return false; }
}
export const asSavedPlace = (poi: POI, es: boolean): SavedPlace => ({
  id: 'extra:guide:' + poi.id, name: (es ? poi.nameEs ?? poi.name : poi.name).slice(0, 180),
  lat: poi.lat, lng: poi.lng, description: (es ? poi.shortDescriptionEs ?? poi.shortDescription : poi.shortDescription).slice(0, 400),
});
export const asMarker = (p: SavedPlace, es: boolean, kind: POI['category'] = 'landmark'): POI => {
  const name = p.name;
  const text = p.description || (es ? 'Lugar del mapa.' : 'Place on the map.');
  return {id:p.id,name,lat:p.lat,lng:p.lng,category:kind,emoji:'📍',triggerRadius:60,shortDescription:text,longDescription:text,facts:[],
    sources:p.source ? [{label:'Wikipedia',url:p.source}] : []};
};
type WikiPage = {pageid?: number; index?: number; title?: string; description?: string; coordinates?: {lat?: number;lon?: number;globe?: string}[]};
async function lookup(params:Record<string,string>, language:string, signal:AbortSignal):Promise<SavedPlace[]> {
  const code = language === 'es' ? 'es' : 'en';
  const base = `https://${code}.wikipedia.org`;
  const url = new URL('/w/api.php',base);
  url.search = new URLSearchParams({action:'query',prop:'coordinates|description',format:'json',formatversion:'2',origin:'*',maxlag:'5',...params}).toString();
  const response = await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Place lookup unavailable');
  const data = await response.json() as {error?:unknown;query?:{pages?:WikiPage[]}};
  if(data.error)throw Error('Place lookup unavailable');
  const pages = Array.isArray(data.query?.pages) ? data.query.pages : [];
  return pages.sort((a,b)=>(a.index??0)-(b.index??0)).flatMap(p=>{
    const c=p.coordinates?.[0];
    if (!Number.isSafeInteger(p.pageid) || typeof p.title!=='string' || (c?.globe && c.globe!=='earth')) return [];
    const result = { id:`extra:wiki:${code}:${p.pageid}`,name:p.title.slice(0,180),description:typeof p.description==='string'?p.description.slice(0,400):'',lat:c?.lat??NaN,lng:c?.lon??NaN,source:`${base}/?curid=${p.pageid}` };
    return valid(result) ? [result] : [];
  });
}
export function searchPlaces(query:string, language:string, signal:AbortSignal) {
  return lookup({generator:'search',gsrsearch:query.slice(0,100),gsrnamespace:'0',gsrlimit:'15'},language,signal);
}
export function placesAround(place:{lat:number;lng:number}, language:string, signal:AbortSignal) {
  return lookup({generator:'geosearch',ggscoord:`${place.lat.toFixed(5)}|${place.lng.toFixed(5)}`,ggsradius:'5000',ggsnamespace:'0',ggslimit:'32'},language,signal);
}
export function nearbyPublicLandmarks(area:{lat:number;lng:number}, language:string, signal:AbortSignal) {
  return lookup({generator:'geosearch',ggscoord:`${area.lat.toFixed(2)}|${area.lng.toFixed(2)}`,ggsradius:'5000',ggsnamespace:'0',ggslimit:'100',colimit:'100'},language,signal);
}

export function highlightPlaces(places:SavedPlace[], center:{lat:number;lng:number}, es:boolean) {
  const signals=/museum|park|palace|historic|theat|galer|gallery|church|cath|cathedral|temple|monument|garden|fort|museo|parque|palacio|iglesia|catedral|teatro|monumento|jard[ií]n|plaza|square|market|mercado|library|biblioteca/i;
  const nearby=places.filter(p=>Math.abs(p.lat-center.lat)+Math.abs(p.lng-center.lng)>0.00006);
  return nearby.filter(p=>signals.test(p.name+' '+p.description)).concat(nearby.filter(p=>!signals.test(p.name+' '+p.description))).slice(0,12)
    .map(p=>asMarker(p,es,/park|garden|parque|jard[ií]n/i.test(p.name+' '+p.description)?'nature':'landmark'));
}
