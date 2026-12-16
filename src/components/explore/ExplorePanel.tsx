import { PlaceRow } from '../SimpleUI';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TravelIcon, categoryIcon } from '../TravelIcon';
import { categoryLabel, categoryOf, matchesCategory, type PlaceCategory } from '../../data/categories';
import { t } from '../../i18n';
import type { POI } from '../../types/poi';
import { distanceKm } from '../../utils/tour';
import { KM_PER_MILE, type OnlineNearbyStatus } from '../../utils/nearbyAttractions';

type Mode='all'|'sights'|'coffee'|PlaceCategory|'saved';
type NearbySettings={
  center:{lat:number;lng:number};enabled:boolean;status:OnlineNearbyStatus;
  extraCount:number;update:(value:boolean)=>void;retry:()=>void;
};
export function ExplorePanel({pois,savedIds,onSelect,onClose,hasGps,exploringOtherPlace=false,destinationName,language='en',nearby,embedded=false,position}:{
  pois:POI[];savedIds:string[];onSelect:(p:POI)=>void;onClose:()=>void;hasGps:boolean;
  exploringOtherPlace?:boolean;destinationName:string;language?:string;nearby?:NearbySettings;embedded?:boolean;position?:{lat:number;lng:number}|null;
}){
  const [mode,setMode]=useState<Mode>('all');
  const es=language==='es';
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};
    window.addEventListener('keydown',escape);
    return()=>window.removeEventListener('keydown',escape);
  },[onClose]);
  const center=nearby?.center??position;
  const isCoffee=(p:POI)=>/coffee|café|cafe|espresso|cafeter/i.test(p.name+' '+p.id);
  const shown=pois.filter(p=>mode==='saved'?savedIds.includes(p.id):mode==='all'||(mode==='sights'?categoryOf(p)!=='food':mode==='coffee'?isCoffee(p):mode==='food'?categoryOf(p)==='food':matchesCategory(p,mode))).sort((a,b)=>center?distanceKm(center,a)-distanceKm(center,b):0);
  const modes:Mode[]=['all','sights','food','coffee'];
  const labels=es?{all:'Todo',sights:'Sitios',food:'Comida',coffee:'Café'}:{all:'All',sights:'Sights',food:'Food',coffee:'Coffee'};
  return <section className="simple-explore" aria-label={es?'Lugares cercanos':'Nearby places'}>
    <div className="simple-filter-row">{modes.map(m=><button aria-pressed={mode===m} onClick={()=>setMode(m)} key={m}>{labels[m as keyof typeof labels]}</button>)}</div>
    {center&&<p className="simple-note">{es?'Ordenado por distancia':'Sorted by distance'}</p>}
    {nearby&&<aside className="nearby-discovery">
      {!nearby.enabled?<><p>{es?'Descubre más lugares, aparte de los de tu itinerario. Solo se envía un área aproximada a Wikipedia; la distancia exacta se calcula aquí.':'Discover more places beyond your itinerary. Wikipedia receives only an approximate area; your exact GPS stays on this device for this search.'}</p><button onClick={()=>nearby.update(true)}>{es?'Buscar más lugares cercanos':'Find more nearby'}</button></>:<>
        <p role="status">{nearby.status==='loading'?(es?'Buscando lugares cercanos…':'Finding nearby places…'):
          nearby.status==='error'?(es?'No se pudieron cargar más lugares. Puedes ver los de la guía.':'Couldn’t load more places. Guide places are still available.'):
          (es?`${nearby.extraCount} lugares adicionales de Wikipedia`:`${nearby.extraCount} extra places from Wikipedia`)}</p>
        <div>{nearby.status==='ready'&&<button onClick={onClose}>{es?'Ver en el mapa':'Show on map'}</button>}{nearby.status==='error'&&<button onClick={nearby.retry}>{es?'Reintentar':'Retry'}</button>}<button onClick={()=>nearby.update(false)}>{es?'Desactivar búsqueda en línea':'Turn off online discovery'}</button></div>
      </>}
    </aside>}
    {shown.length?<div className="simple-list">{shown.map(p=><PlaceRow key={p.id} place={p} es={es} origin={center} onClick={()=>onSelect(p)}/>)}</div>:<p className="simple-note">{es?'No hay lugares en esta categoría.':'No places in this category.'}</p>}
    <details className="simple-extra"><summary>{es?'Más filtros':'More filters'}</summary><div className="simple-filter-row">{(['saved','history','stories','facts','nature'] as Mode[]).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{m==='saved'?(es?'Guardados':'Saved'):categoryLabel(m as PlaceCategory,language)}</button>)}</div></details>
  </section>;
}
