import { LocationMarker, type MarkerStyle } from './LocationMarker';
import { europeCities, europePOIs } from '../../data/europe-pois';
import { destinations, type Destination as Demo } from '../../data/destinations';
import { Circle,MapContainer,Marker,Polyline,TileLayer,Tooltip,useMap,useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useEffect,useRef,useState } from 'react';
import { bostonPOIs } from '../../data/boston-pois';
import { romePOIs } from '../../data/rome-pois';
import { guatemalaCityPOIs,zacapaPOIs } from '../../data/guatemala-pois';
import { zacapaExtraPOIs } from '../../data/zacapa-extra-pois';
import { romeExpansionPOIs,guatemalaExpansionPOIs,zacapaExpansionPOIs } from '../../data/expansion-pois';
import type { UserPosition } from '../../hooks/useGeolocation';
import type { POI } from '../../types/poi';
const CENTERS = Object.fromEntries(destinations.map(({id,lat,lng})=>[id,{center:[lat,lng] as [number,number],zoom:id==='algarve'?10:id==='boston'?15:id==='zacapa'?12:14}]));
function icon(p:POI,index:number,selected:boolean){
  const wrapper=document.createElement('span');
  const mark=document.createElement('span');mark.setAttribute('aria-hidden','true');mark.textContent=String(index+1);wrapper.append(mark);
  const title=document.createElement('span');title.className='sr-only';title.textContent=p.name;wrapper.append(title);
  return L.divIcon({className:'poi-marker poi-marker--compact'+(selected?' selected':''),html:wrapper,iconSize:[48,48],iconAnchor:[24,24]});
}
function Motion({position,extraCenter,demo,demoFocusKey,focusLocation,focusedPOI}:{position:UserPosition|null;extraCenter?:{lat:number;lng:number}|null;demo:Demo;demoFocusKey:number;focusLocation:boolean;focusedPOI:POI|null}){
  const map=useMap();
  const lastFocus=useRef(-1);
  const didInitialGps=useRef(false);
  useEffect(()=>{
    if (demoFocusKey===0 && position && !didInitialGps.current){
      didInitialGps.current=true;
      map.flyTo([position.lat,position.lng],15,{duration:1.2});
      return;
    }
    if (demoFocusKey<=0 || demoFocusKey===lastFocus.current) return;
    lastFocus.current=demoFocusKey;
    if (focusLocation && position) map.flyTo([position.lat,position.lng],15,{duration:1.2});
    else if(extraCenter)map.flyTo([extraCenter.lat,extraCenter.lng],14,{duration:1.2});
    else { const destination=CENTERS[demo]; if (destination) map.flyTo(destination.center,destination.zoom,{duration:1.2}); }
  },[position,map,demo,demoFocusKey,focusLocation,extraCenter]);
  useEffect(()=>{if(focusedPOI)map.flyTo([focusedPOI.lat,focusedPOI.lng],16,{duration:.8})},[focusedPOI,map]);
  return null;
}
function TileStatus({setLoading}:{setLoading:(v:boolean)=>void}){useMapEvents({movestart:()=>setLoading(true),moveend:()=>setLoading(false),zoomstart:()=>setLoading(true),zoomend:()=>setLoading(false)});return null}
export function TravelMap({position,extraCenter,focusLocation=false,onSelectPOI,demo,demoFocusKey,focusedPOI,filteredPOIs,activeTour=[],darkMode=false,markerStyle='dot',onMarkerCustomize,es=false}:{position:UserPosition|null;extraCenter?:{lat:number;lng:number}|null;focusLocation?:boolean;onSelectPOI:(p:POI)=>void;demo:Demo;demoFocusKey:number;focusedPOI:POI|null;filteredPOIs?:POI[];activeTour?:POI[];darkMode?:boolean;markerStyle?:MarkerStyle;onMarkerCustomize?:()=>void;es?:boolean}){const [loading,setLoading]=useState(false);const defaults=europeCities.some(c=>c[0]===demo)?europePOIs.filter(p=>p.id.startsWith(demo+'-')):demo==='boston'?bostonPOIs:demo==='guatemala'?[...guatemalaCityPOIs,...guatemalaExpansionPOIs]:demo==='zacapa'?[...zacapaPOIs,...zacapaExtraPOIs,...zacapaExpansionPOIs]:[...romePOIs,...romeExpansionPOIs];const pois=filteredPOIs??defaults;return <><MapContainer center={CENTERS[demo]?.center??CENTERS.rome.center} zoom={14} zoomControl={false} attributionControl className={'travel-map '+(darkMode?'map-dark':'')}><TileLayer keepBuffer={4} attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{activeTour.length>1&&<Polyline positions={activeTour.map(p=>[p.lat,p.lng] as [number,number])} pathOptions={{color:'#0F766E',weight:5,opacity:1,lineCap:'round',lineJoin:'round'}}/>}{pois.map((p,i)=><Marker key={p.id} position={[p.lat,p.lng]} icon={icon(p,i,focusedPOI?.id===p.id)} title={p.name} alt={p.name} eventHandlers={{click:()=>onSelectPOI(p)}}><Tooltip direction="bottom" offset={[0,12]} permanent={false}>{p.name}</Tooltip></Marker>)}{position&&<><Circle center={[position.lat,position.lng]} radius={position.accuracy} interactive={false} pathOptions={{stroke:false,fillColor:'#0F766E',fillOpacity:0}}/><LocationMarker at={[position.lat,position.lng]} style={markerStyle} onCustomize={onMarkerCustomize} es={es}/></>}<Motion extraCenter={extraCenter} focusLocation={focusLocation} position={position} demo={demo} demoFocusKey={demoFocusKey} focusedPOI={focusedPOI}/><TileStatus setLoading={setLoading}/></MapContainer>{loading&&<div className="map-loading" aria-label="Loading map"><span/></div>}</>}
