import {formatDistance} from '../utils/units';
import {useEffect,useState} from 'react';
import {MobileSheet} from './SimpleUI';
import {MapContainer,TileLayer,Polyline,CircleMarker,useMap} from 'react-leaflet';
import type {POI} from '../types/poi';
import type {Lang} from '../utils/dayCards';
import type {WalkRoute} from '../utils/walkingRoute';
import {tr} from '../utils/familyGuide';
function FitRecap({stops,routes}:{stops:POI[];routes:WalkRoute[]}){const map=useMap();useEffect(()=>{const fit=()=>{map.invalidateSize();const coords:[number,number][]=routes.flatMap(r=>r.path.map(p=>[p.latitude,p.longitude] as [number,number]));if(!coords.length)coords.push(...stops.map(p=>[p.lat,p.lng] as [number,number]));if(coords.length>1)map.fitBounds(coords,{padding:[18,18],maxZoom:17,animate:false})};const timer=window.setTimeout(fit,150);return()=>clearTimeout(timer)},[map,stops,routes]);return null}
export type Stamp={id:string;name:string;date:string};
export function readStamps():Stamp[]{try{return JSON.parse(localStorage.getItem('smarttravel-passport')??'[]')}catch{return []}}
export function saveStamp(p:POI){const list=readStamps();if(!list.some(s=>s.id===p.id)){list.push({id:p.id,name:p.name,date:new Date().toISOString().slice(0,10)});localStorage.setItem('smarttravel-passport',JSON.stringify(list))}return list}
export function TourPassport({lang,stops,visited,routes,passport,onClose}:{lang:Lang;stops:POI[];visited:string[];routes:WalkRoute[];passport:Stamp[];onClose:()=>void}){
 const [result,setResult]=useState('');
 const done=stops.filter(p=>visited.includes(p.id));const km=routes.reduce((n,r)=>n+r.length,0)/1000;
 const title=stops.length?tr(lang,'Tour recap','Resumen del tour','Resumo do passeio'):tr(lang,'Tour passport','Pasaporte de viaje','Passaporte de viagem');
 const share=async()=>{const text='Smart Travel AI — '+title+'\n'+done.map(p=>'★ '+p.name).join('\n')+'\n'+passport.length+' '+tr(lang,'passport stamps','sellos','selos');try{if(navigator.share)await navigator.share({title,text});else{await navigator.clipboard.writeText(text);setResult(tr(lang,'Copied','Copiado','Copiado'))}}catch{setResult(tr(lang,'Sharing cancelled or unavailable','No se pudo compartir','Partilha indisponível'))}};
 return <MobileSheet title={title} es={lang==='es'} onClose={onClose}>
 {stops.length>0&&<><div className="recap-map"><MapContainer center={[stops[0].lat,stops[0].lng]} zoom={16} scrollWheelZoom={false} zoomControl={false}><TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors"/><FitRecap stops={stops} routes={routes}/>{routes.map((r,i)=><Polyline key={i} positions={r.path.map(p=>[p.latitude,p.longitude] as [number,number])} pathOptions={{color:'#0f766e',weight:5}}/>)}{stops.map(p=><CircleMarker key={p.id} center={[p.lat,p.lng]} radius={7} pathOptions={{color:'#0f766e',fillColor:visited.includes(p.id)?'#0f766e':'#fff',fillOpacity:1}}/>)}</MapContainer></div><div className="recap-stats"><strong>{done.length}/{stops.length}<small>{tr(lang,'Stops visited','Paradas visitadas','Paragens visitadas')}</small></strong><strong>{formatDistance(km*1000,lang)}<small>{tr(lang,'Planned route','Ruta planificada','Rota planeada')}</small></strong></div>{stops.map(p=><div className="recap-stop" key={p.id}>{visited.includes(p.id)?'★':'○'} {p.name}{visited.includes(p.id)&&p.imageUrl&&<img src={p.imageUrl} alt={p.name} loading="lazy"/>}</div>)}</>}
 <h3>{tr(lang,'Passport stamps','Sellos del pasaporte','Selos do passaporte')} · {passport.length}</h3>{passport.map(s=><div key={s.id} className="recap-stop">★ {s.name} <small>{s.date}</small></div>)}{!passport.length&&<p>{tr(lang,'Visit a stop to earn your first stamp.','Visita una parada para ganar tu primer sello.','Visite uma paragem para ganhar o primeiro selo.')}</p>}<button className="simple-primary" onClick={share}>{tr(lang,'Share recap','Compartir resumen','Partilhar resumo')}</button>{result&&<p role="status">{result}</p>}
 </MobileSheet>
}
