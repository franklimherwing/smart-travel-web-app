import {VectorBase} from './VectorBase';
import {SoundControl} from '../walk/SoundControl';
import {formatDistance} from '../../utils/units';
import type {Lang} from '../../utils/dayCards';
import { EXPLORER_GLYPH } from './ExplorerGlyph';
import { LocationMarker, type MarkerStyle } from './LocationMarker';
import { destinations, type Destination as Demo } from '../../data/destinations';
import { Circle,MapContainer,Marker,TileLayer,useMap,useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useEffect,useMemo,useRef,useState } from 'react';
import type { UserPosition } from '../../hooks/useGeolocation';
import type { POI } from '../../types/poi';
import { nearestPlaces,pinKind } from '../../data/mapFirst';
import { distanceKm } from '../../utils/tour';
import { TravelIcon } from '../TravelIcon';
import { RADIUS_METRES, insideRadius } from '../../utils/mainScreen';
import { STREET_ZOOM,streetFocus,type ViewFocusState } from '../../utils/streetViewport';
const centers=Object.fromEntries(destinations.map(({id,lat,lng})=>[id,{lat,lng}]));
type LatLng={lat:number;lng:number};
const ll=(p:LatLng):[number,number]=>[p.lat,p.lng];
type Rect={x:number;y:number;w:number;h:number};
const intersects=(a:Rect,b:Rect)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function Pin({poi,n,done,label,offset,es,kids,onSelect}:{poi:POI;n?:number;done:boolean;label:boolean;offset?:{x:number;y:number;w:number};es:boolean;kids:boolean;onSelect:()=>void}){
 const name=es?poi.nameEs??poi.name:poi.name;
 const icon=useMemo(()=>{
  const body=document.createElement('span');body.className='radius-pin-body '+(label?'labeled':'dot')+(n?' numbered':'')+(done?' completed':'');
  if(done||n)body.textContent=done?(kids?'★':'✓'):String(n);else if(kids&&label){body.classList.add('cartoon-landmark');body.textContent=poi.placeKind==='park'?'🌳':poi.placeKind==='food'?'🍴':poi.placeKind==='coffee'?'☕':poi.placeKind==='water'?'💧':poi.category==='religion'?'⛪':'🏛️';}
  const el=document.createElement('span');el.className='radius-pin-wrap';el.append(body);
  if(label&&offset){
   const chip=document.createElement('span');chip.className='radius-pin-label';chip.textContent=name;chip.style.left=offset.x+'px';chip.style.top=offset.y+'px';chip.style.width=offset.w+'px';el.append(chip);
   const line=document.createElement('span');line.className='radius-pin-leader';const x=offset.x+offset.w/2,y=offset.y+12;line.style.width=Math.hypot(x,y)+'px';line.style.transform='rotate('+Math.atan2(y,x)+'rad)';el.prepend(line);
  }
  return L.divIcon({className:'radius-pin',html:el,iconSize:[24,24],iconAnchor:[12,12]});
 },[name,n,done,label,kids,poi.placeKind,poi.category,offset?.x,offset?.y,offset?.w]);
 return <Marker position={ll(poi)} title={name} alt={name} icon={icon} zIndexOffset={label?600:0} eventHandlers={{click:onSelect}}/>;
}
function Pins({places,tour,next,completed,origin,onSelect,es,kids}:{places:POI[];tour:POI[];next?:POI;completed:string[];origin:LatLng;onSelect:(p:POI)=>void;es:boolean;kids:boolean}){
 const map=useMap();const [revision,setRevision]=useState(0);
 useMapEvents({moveend:()=>setRevision(v=>v+1),zoomend:()=>setRevision(v=>v+1),resize:()=>setRevision(v=>v+1)});
 const pins=useMemo(()=>{
  const size=map.getSize(), bounds=map.getBounds(), ordered=nearestPlaces(insideRadius(places,origin),origin);
  const sightseeing=ordered.filter(p=>['sight','park'].includes(pinKind(p)));
  const priorities=[...tour,...sightseeing.filter(p=>!p.id.includes('-osm-')),...sightseeing,...ordered];
  const unique=[...new Map(priorities.map(p=>[p.id,p])).values()].filter(p=>distanceKm(origin,p)<=RADIUS_METRES/1000&&bounds.contains(ll(p)));
  const visible=unique.filter(p=>bounds.contains(ll(p))); const chosen=new Map<string,{x:number;y:number;w:number}>();
  const occupied:Rect[]=[{x:0,y:0,w:size.x,h:115},{x:0,y:size.y-84,w:size.x,h:84}];
  // Collisions are checked in screen pixels. Offset chips have small leaders; no label crosses a map edge.
  const possible=[[0,-40],[0,20],[-1,-12],[1,-12],[-1,-44],[1,-44],[-1,20],[1,20],[0,-72],[0,52],[-2,-60],[2,-60],[-2,36],[2,36],[0,-104],[0,84],[-2,-100],[2,76],[-2,76],[2,-100]];
  for(const p of visible){
   if(chosen.size>=12)break;
   const point=map.latLngToContainerPoint(ll(p)), name=es?p.nameEs??p.name:p.name;
   const w=Math.min(145,Math.max(58,Math.ceil(name.length*6.8)+14)),h=26;
   for(const [side,y] of possible){
    const x=side===0?-w/2:side<0?-w-14-(Math.abs(side)-1)*30:14+(side-1)*30;
    const rect={x:point.x+x,y:point.y+y,w,h};
    if(rect.x<5||rect.x+rect.w>size.x-5||rect.y<5||rect.y+rect.h>size.y-5||occupied.some(r=>intersects({...rect,x:rect.x-3,y:rect.y-3,w:rect.w+6,h:rect.h+6},r)))continue;
    chosen.set(p.id,{x,y,w});occupied.push(rect);break;
   }
  }
  const occupiedDots=new Set<string>();
  return visible.filter(p=>{
   if(chosen.has(p.id)||tour.some(s=>s.id===p.id)||completed.includes(p.id))return true;
   const point=map.latLngToContainerPoint(ll(p)), key=Math.floor(point.x/10)+':'+Math.floor(point.y/10);
   if(occupiedDots.has(key))return false;occupiedDots.add(key);return true;
  }).map(p=>({p,offset:chosen.get(p.id)}));
 },[map,revision,places,tour,completed,origin.lat,origin.lng,es]);
 return <>{pins.map(({p,offset})=><Pin key={p.id} poi={p} n={p.id===next?.id?tour.findIndex(q=>q.id===p.id)+1:undefined} done={completed.includes(p.id)} label={!!offset} offset={offset} es={es} kids={kids} onSelect={()=>onSelect(p)}/>)}</>;
}
function focusStreet(map:L.Map,p:LatLng){map.setView(ll(p),STREET_ZOOM,{animate:false})}
function MapMotion({origin,focusKey,focused,followGps,position}:{origin:LatLng;focusKey:number;focused:POI|null;followGps:boolean;position:UserPosition|null}){
 const map=useMap(),last=useRef<ViewFocusState>({key:null,gps:false});
 useEffect(()=>{const decision=streetFocus(last.current,focusKey,!!(followGps&&position));last.current=decision.state;if(decision.focus)focusStreet(map,origin)},[map,origin.lat,origin.lng,focusKey,followGps,position]);
 useEffect(()=>{if(focused)map.panTo(ll(focused),{animate:true})},[focused,map]);
 useEffect(()=>{const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));observer.observe(map.getContainer());return()=>observer.disconnect()},[map]);
 // Expose the visible zoom for QA without exposing or storing a GPS coordinate.
 useEffect(()=>{const update=()=>{map.getContainer().dataset.mapZoom=String(map.getZoom())};update();map.on('zoomend',update);return()=>{map.off('zoomend',update)}},[map]);return null;
}
function RadiusLabel({origin,lang}:{origin:LatLng;lang:Lang}){
 // South point on the geodesic circle, not an estimated city label.
 const south={lat:origin.lat-RADIUS_METRES/6371000*180/Math.PI,lng:origin.lng};
 const icon=useMemo(()=>{const el=document.createElement('span');el.textContent=formatDistance(RADIUS_METRES,lang);return L.divIcon({className:'radius-label',html:el,iconSize:[64,24],iconAnchor:[32,12]})},[lang]);
 return <Marker position={ll(south)} icon={icon} interactive={false} keyboard={false} zIndexOffset={500}/>;
}
function Recenter({onRecenter,es}:{onRecenter:()=>void;es:boolean}){
 return <button className="radius-recenter" aria-label={es?'Mi ubicación':'Recenter on me'} onClick={onRecenter}><TravelIcon name="locate"/></button>
}
export function TravelMap({position,extraCenter,focusLocation=false,onSelectPOI,demo,demoFocusKey,focusedPOI,filteredPOIs=[],activeTour=[],nextStop,completed=[],onRecenter=()=>{},darkMode=false,onMarkerCustomize,es=false,onRetry=()=>{},locationError,cityLabel,followGps=true,showControls=true,kidMode=false,onToggleKids=()=>{},lang=es?'es':'en'}:{position:UserPosition|null;extraCenter?:LatLng|null;focusLocation?:boolean;onSelectPOI:(p:POI)=>void;demo:Demo;demoFocusKey:number;focusedPOI:POI|null;filteredPOIs?:POI[];activeTour?:POI[];nextStop?:POI;completed?:string[];darkMode?:boolean;markerStyle?:MarkerStyle;onMarkerCustomize?:()=>void;es?:boolean;onRetry?:()=>void;locationError?:string|null;cityLabel?:string;followGps?:boolean;showControls?:boolean;onRecenter?:()=>void;showRoute?:boolean;kidMode?:boolean;onToggleKids?:()=>void;lang?:Lang}){
 const center=extraCenter??centers[demo]??centers.venice;const gps=!!position&&(followGps||focusLocation);const origin=gps?position!:center;
 return <MapContainer center={ll(origin)} zoom={STREET_ZOOM} zoomControl={false} zoomSnap={.25} doubleClickZoom={false} scrollWheelZoom={false} attributionControl className={"travel-map"+(kidMode?" kids-map":"")}><TileLayer keepBuffer={2} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>{kidMode&&<VectorBase language={lang}/>}<Circle center={ll(origin)} radius={RADIUS_METRES} interactive={false} pathOptions={{color:'#0F766E',weight:2,fill:false,dashArray:'6 6'}}/><RadiusLabel origin={origin} lang={lang}/><Pins places={filteredPOIs} tour={activeTour} next={nextStop} completed={completed} origin={origin} onSelect={onSelectPOI} es={es} kids={kidMode}/>{gps&&position&&<><Circle center={ll(position)} radius={Math.min(position.accuracy,3000)} interactive={false} pathOptions={{stroke:false,fillColor:'#007AFF',fillOpacity:.16}}/><LocationMarker at={ll(position)} style={kidMode?'explorer':'dot'} onCustomize={onMarkerCustomize} es={es}/></>}<MapMotion origin={origin} position={position} focusKey={demoFocusKey} focused={focusedPOI} followGps={gps}/>{showControls&&<><div className="radius-sound"><SoundControl lang={lang}/></div><Recenter onRecenter={onRecenter} es={es}/><button className="radius-kids" aria-label={es?'Modo infantil':'Kids Mode'} aria-pressed={kidMode} onClick={onToggleKids}><span aria-hidden="true" dangerouslySetInnerHTML={{__html:EXPLORER_GLYPH}}/></button></>} {locationError&&!position&&showControls&&<button className="radius-location-status" onClick={onRetry}>{es?`Ubicación desactivada · ${cityLabel??demo}`:`Location off · showing ${cityLabel??demo}`}</button>}</MapContainer>
}
