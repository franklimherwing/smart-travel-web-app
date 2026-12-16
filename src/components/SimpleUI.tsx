import { useRef, useState } from 'react';
import { TravelIcon, type IconName } from './TravelIcon';
import type { POI } from '../types/poi';
import { distanceKm, walkingMinutes } from '../utils/tour';
import { categoryOf } from '../data/categories';

export type Tab = 'today' | 'map' | 'nearby' | 'more';
export function TabBar({tab,es,onChange}:{tab:Tab;es:boolean;onChange:(t:Tab)=>void}){
  const tabs: [Tab,IconName,string][] = [['today','calendar',es?'Hoy':'Today'],['map','map',es?'Mapa':'Map'],['nearby','pin',es?'Cerca de mí':'Near Me'],['more','more',es?'Más':'More']];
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
    <span className="simple-row-text"><strong>{es?(place.nameEs??place.name):place.name}</strong><small>{km===null?(es?'Distancia con GPS':'Distance with GPS'):`${walkingMinutes(km)} min · ${km.toFixed(1)} km`}</small></span><TravelIcon name="chevron"/>
  </button>;
}
export function TodaySheet({title,summary,stops,es,origin,onGo,onSelect,onView}:{title:string;summary:string;stops:POI[];es:boolean;origin:{lat:number;lng:number}|null;onGo:()=>void;onSelect:(p:POI)=>void;onView?:(v:'list'|'map')=>void}){
  const [level,setLevel]=useState(1);
  const pointer=useRef<number|null>(null);
  function step(delta:number){setLevel(v=>Math.max(0,Math.min(2,v+delta)))}
  return <section className={'simple-today-sheet level-'+level} aria-label={title}>
    <button className="simple-sheet-handle" aria-label={es?'Cambiar tamaño de lista':'Resize itinerary sheet'} onPointerDown={e=>{pointer.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const start=pointer.current;pointer.current=null;if(start!==null&&Math.abs(e.clientY-start)>20)step(e.clientY<start?1:-1);else setLevel(v=>(v+1)%3)}} onPointerCancel={()=>{pointer.current=null}} onClick={e=>{if(e.detail===0)setLevel(v=>(v+1)%3)}}><span/></button>
    <div className="simple-heading"><h2>{title}</h2>{onView&&<Toggle value="map" es={es} onChange={onView}/>}</div><p className="simple-summary">{summary}</p>
    {level>0&&<div className="simple-sheet-list">{stops.slice(0,level===1?3:stops.length).map((p,i)=><PlaceRow key={p.id} place={p} index={i} es={es} origin={i?stops[i-1]:origin} onClick={()=>onSelect(p)}/>)}</div>}
    <button className="simple-primary" disabled={!stops.length} onClick={onGo}>{es?'IR':'GO'}</button>
  </section>;
}
export function MenuRow({icon,label,detail,onClick}:{icon:IconName;label:string;detail?:string;onClick:()=>void}){
  return <button className="simple-menu-row" onClick={onClick}><TravelIcon name={icon}/><span>{label}</span>{detail&&<small>{detail}</small>}<TravelIcon name="chevron"/></button>;
}
