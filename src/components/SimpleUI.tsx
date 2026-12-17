import {formatDistance} from '../utils/units';
import {tr} from '../utils/familyGuide';
import type {Lang} from '../utils/dayCards';
import { useRef, useState } from 'react';
import { TravelIcon, type IconName } from './TravelIcon';
import type { POI } from '../types/poi';
import { distanceKm, walkingMinutes } from '../utils/tour';
import { categoryOf } from '../data/categories';

export type Tab = 'today' | 'map' | 'nearby' | 'more';
export function TabBar({tab,es,lang=es?"es":"en",onChange}:{tab:Tab;es:boolean;lang?:Lang;onChange:(t:Tab)=>void}){
  const tabs: [Tab,IconName,string][] = [['map','home',tr(lang,'Home','Inicio','Início')],['today','calendar',tr(lang,'My itinerary','Mi itinerario','Itinerário')],['nearby','pin',tr(lang,'Near Me','Cerca de mí','Perto de mim')],['more','more',tr(lang,'More','Más','Mais')]];
  return <nav className="simple-tabs" aria-label={es?'Navegación principal':'Main navigation'}>{tabs.map(([id,icon,label])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>onChange(id)}><TravelIcon name={icon}/><span>{label}</span></button>)}</nav>;
}
export function Toggle({value,es,onChange}:{value:'list'|'map';es:boolean;onChange:(v:'list'|'map')=>void}){
  return <div className="simple-toggle" role="group" aria-label={es?'Vista':'View'}>{(['list','map'] as const).map(v=><button key={v} aria-pressed={value===v} onClick={()=>onChange(v)}>{v==='list'?(es?'Lista':'List'):(es?'Mapa':'Map')}</button>)}</div>;
}
export function PlaceRow({place,index,es,origin,completed,onClick}:{place:POI;index?:number;es:boolean;origin?:{lat:number;lng:number}|null;completed?:boolean;onClick:()=>void}){
  const km=origin?distanceKm(origin,place):null;
  const cat=categoryOf(place);
  return <button className={'simple-place-row'+(completed?' complete':'')} onClick={onClick}>
    <span className="simple-row-number">{completed?'✓':index!==undefined?index+1:<TravelIcon name={cat==='food'?'food':cat==='nature'?'nature':'pin'}/>}</span>
    <span className="simple-row-text"><strong>{es?(place.nameEs??place.name):place.name}</strong><small>{km===null?(es?'Distancia con GPS':'Distance with GPS'):`${walkingMinutes(km)} min · ${formatDistance(km*1000,es?"es":"en")}`}{place.price&&place.priceVerification&&<> · <span className={place.price==='FREE'?'map-price-free':''}>{es&&place.price==='FREE'?'GRATIS':place.price}</span></>}</small></span><TravelIcon name="chevron"/>
  </button>;
}
export function TodaySheet({title,summary,stops,es,origin,onGo,onSelect,nextStop,onItinerary,onCustomize,extras,initialLevel=0}:{title:string;summary:string;stops:POI[];es:boolean;origin:{lat:number;lng:number}|null;onGo:()=>void;onSelect:(p:POI)=>void;nextStop?:POI;onItinerary:()=>void;onCustomize:()=>void;extras?:React.ReactNode;initialLevel?:number}){
  const [level,setLevel]=useState(initialLevel);
  const pointer=useRef<number|null>(null);
  function step(delta:number){setLevel(v=>Math.max(0,Math.min(2,v+delta)))}
  const shown=level?stops:nextStop?[nextStop]:[];
  return <section className={'simple-today-sheet level-'+level} aria-label={title}>
    <button className="simple-sheet-handle" aria-label={es?'Cambiar tamaño de lista':'Resize itinerary sheet'} onPointerDown={e=>{pointer.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const start=pointer.current;pointer.current=null;if(start!==null&&Math.abs(e.clientY-start)>20)step(e.clientY<start?1:-1);else setLevel(v=>(v+1)%3)}} onPointerCancel={()=>{pointer.current=null}} onClick={e=>{if(e.detail===0)setLevel(v=>(v+1)%3)}}><span/></button>
    <button className="map-sheet-title" aria-expanded={level>0} onClick={()=>setLevel(v=>v===0?1:0)}><h2>{title}</h2><TravelIcon name="chevron"/></button><p className="simple-summary">{summary}</p>
    <div className="simple-sheet-list">{shown.map(p=>{const i=stops.findIndex(s=>s.id===p.id);return <PlaceRow key={p.id} place={p} index={i} es={es} origin={i>0?stops[i-1]:origin} onClick={()=>onSelect(p)}/>})}{!shown.length&&<p className="simple-note">{es?'No hay paradas disponibles.':'No stops available.'}</p>}{level>0&&<><button className="simple-text-action" onClick={onItinerary}>{es?'Mi itinerario':'My itinerary'}<TravelIcon name="chevron"/></button><button className="simple-text-action" onClick={onCustomize}>{es?'Configurar recorrido':'Customize tour'}<TravelIcon name="chevron"/></button>{extras}</>}</div>
    <button className="simple-primary" disabled={!nextStop} onClick={onGo}>{es?'IR':'GO'}</button>
  </section>;
}
export function MenuRow({icon,label,detail,onClick}:{icon:IconName;label:string;detail?:string;onClick:()=>void}){
  return <button className="simple-menu-row" onClick={onClick}><TravelIcon name={icon}/><span>{label}</span>{detail&&<small>{detail}</small>}<TravelIcon name="chevron"/></button>;
}

export function NearbySheet({es,collapsed,onToggle,children}:{es:boolean;collapsed:boolean;onToggle:()=>void;children:React.ReactNode}){
  const start=useRef<number|null>(null);
  const dragged=useRef(false);
  return <section className={'simple-page simple-nearby'+(collapsed?' is-collapsed':'')} aria-label={es?'Cerca de mí':'Near Me'}>
    <button className="nearby-sheet-toggle" aria-expanded={!collapsed} aria-controls="nearby-sheet-content" aria-label={collapsed?(es?'Expandir lugares cercanos':'Expand nearby places'):(es?'Bajar lugares cercanos':'Lower nearby places')}
      onPointerDown={e=>{start.current=e.clientY;dragged.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerUp={e=>{const y=start.current;start.current=null;if(y!==null&&Math.abs(e.clientY-y)>20){dragged.current=true;if((e.clientY>y&&!collapsed)||(e.clientY<y&&collapsed))onToggle()}}}
      onPointerCancel={()=>{start.current=null;dragged.current=false}}
      onClick={()=>{if(dragged.current){dragged.current=false;return}onToggle()}}>
      <span className="nearby-drag-handle" aria-hidden="true"/><h2>{es?'Cerca de mí':'Near Me'}</h2><TravelIcon name="chevron"/>
    </button>
    <div id="nearby-sheet-content" hidden={collapsed}>{children}</div>
  </section>;
}

export function MobileSheet({title,es,onClose,children}:{title:string;es:boolean;onClose:()=>void;children:React.ReactNode}){
 const start=useRef<number|null>(null);
 return <><button className="radius-sheet-backdrop" aria-label={es?'Cerrar menú':'Close menu'} onClick={onClose}/><section className="radius-sheet" aria-label={title} onKeyDown={e=>{if(e.key==='Escape')onClose()}}>
 <header><button className="radius-drag" aria-label={es?'Desliza para cerrar':'Swipe down to close'} onPointerDown={e=>{start.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{if(start.current!==null&&e.clientY-start.current>24)onClose();start.current=null}} onClick={e=>{if(e.detail===0)onClose()}}><span/></button><div><h2>{title}</h2><button className="radius-close" onClick={onClose} aria-label={es?'Cerrar':'Close'}><TravelIcon name="close"/></button></div></header>
 <div className="radius-sheet-content">{children}</div></section></>;
}
export type RowMetric={meters:number;seconds:number};
export function RadiusPlaceRow({place,index,es,origin,complete,onSelect,onGo,metric,withFacts=false,lang=es?"es":"en"}:{place:POI;index?:number;es:boolean;origin:{lat:number;lng:number};complete?:boolean;onSelect:()=>void;onGo:()=>void;metric?:RowMetric;withFacts?:boolean;lang?:string}){
 const km=metric?metric.meters/1000:distanceKm(origin,place),minutes=metric?Math.max(1,Math.ceil(metric.seconds/60)):walkingMinutes(km);
 const facts=es?place.factsEs??place.facts:place.facts;
 return <article className={'radius-place-row'+(complete?' complete':'')}><button className="radius-row-detail" onClick={onSelect}><span className="radius-number">{complete?'✓':index!==undefined?index+1:<TravelIcon name="pin"/>}</span><span className="radius-row-body"><strong>{es?place.nameEs??place.name:place.name}</strong><small>{!metric?'~':''}{minutes} min · {formatDistance(km*1000,lang)}</small>{withFacts&&facts.length>0&&<><small className="radius-see">{es?'VERÁS':'YOU WILL SEE'}</small><ul>{facts.slice(0,3).map((f,i)=><li key={i}>{f}</li>)}</ul></>}</span>{place.price&&place.priceVerification&&<span className={place.price==='FREE'?'map-price-free':'radius-price'}>{es&&place.price==='FREE'?'GRATIS':place.price}</span>}</button><button className="radius-row-go" aria-label={(es?'Ir a ':'Go to ')+(es?place.nameEs??place.name:place.name)} disabled={complete} onClick={onGo}>{complete?'✓':es?'IR':'GO'}</button></article>
}
